"use strict";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { initDb } = require("../db");
const { createApp } = require("../app");

function extractCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

const SAMPLE_PROJECT = {
  v: 2,
  stage: { w: 14, d: 10 },
  params: {},
  formationId: "symphonic",
  layoutId: "american",
  musicians: [
    { key: "fl", x: 1, y: 1 },
    { key: "cl", x: 2, y: 1 },
  ],
};

describe("Podium backend integration", () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = initDb(":memory:");
    const config = {
      nodeEnv: "test",
      isProd: false,
      port: 0,
      baseUrl: "http://127.0.0.1",
      googleClientId: "test-client-id.apps.googleusercontent.com",
      googleClientSecret: "super-secret-value",
      adminEmails: new Set(["admin@test.local"]),
      sessionSecret: "test-session-secret",
      sessionTtlDays: 30,
      sqlitePath: ":memory:",
      devAuthEnabled: true,
    };
    const { app } = createApp({ db, config });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (db) db.close();
  });

  it("serves healthcheck, dynamic config.js (without secrets), and blocks internal files", async () => {
    const h = await fetch(`${baseUrl}/health`);
    assert.equal(h.status, 200);
    const hj = await h.json();
    assert.equal(hj.status, "ok");

    const cfgRes = await fetch(`${baseUrl}/config.js`);
    assert.equal(cfgRes.status, 200);
    const cfgTxt = await cfgRes.text();
    assert.match(cfgTxt, /"backendEnabled":true/);
    assert.match(cfgTxt, /test-client-id\.apps\.googleusercontent\.com/);
    assert.doesNotMatch(cfgTxt, /super-secret-value/);

    const idx = await fetch(`${baseUrl}/`);
    assert.equal(idx.status, 200);

    const cloudJs = await fetch(`${baseUrl}/cloud.js`);
    assert.equal(cloudJs.status, 200);

    // Ensure backend files are not statically exposed
    const secretFile = await fetch(`${baseUrl}/server/config.js`);
    assert.equal(secretFile.status, 404);
    const pkgFile = await fetch(`${baseUrl}/package.json`);
    assert.equal(pkgFile.status, 404);
  });

  it("enforces authentication on protected routes and admin authorization on /api/admin/*", async () => {
    const meAnon = await fetch(`${baseUrl}/auth/me`).then((r) => r.json());
    assert.equal(meAnon.authenticated, false);

    assert.equal((await fetch(`${baseUrl}/api/projects`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/api/admin/stats`)).status, 401);

    // Login as non-admin user
    const loginUser = await fetch(`${baseUrl}/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "musician@test.local", name: "Mario Rossi" }),
    });
    assert.equal(loginUser.status, 200);
    const userCookie = extractCookies(loginUser);
    assert.match(userCookie, /podium_sid=/);

    const meUser = await fetch(`${baseUrl}/auth/me`, { headers: { Cookie: userCookie } }).then((r) => r.json());
    assert.equal(meUser.authenticated, true);
    assert.equal(meUser.user.email, "musician@test.local");
    assert.equal(meUser.user.isAdmin, false);

    // Non-admin gets 403 on admin stats
    const forbidden = await fetch(`${baseUrl}/api/admin/stats`, { headers: { Cookie: userCookie } });
    assert.equal(forbidden.status, 403);
  });

  it("supports full project & preset CRUD, conflict detection, user isolation, analytics, and logout", async () => {
    // Login as admin
    const loginAdmin = await fetch(`${baseUrl}/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@test.local", name: "Direttore" }),
    });
    const adminCookie = extractCookies(loginAdmin);

    // Login as second user for isolation test
    const loginOther = await fetch(`${baseUrl}/auth/dev-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "other@test.local", name: "Altro Utente" }),
    });
    const otherCookie = extractCookies(loginOther);

    // Create project
    const createdRes = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ name: "Concerto di Natale", data: SAMPLE_PROJECT }),
    });
    assert.equal(createdRes.status, 201);
    const created = await createdRes.json();
    assert.equal(created.name, "Concerto di Natale");
    assert.equal(created.musicianCount, 2);

    // Other user cannot access admin's project
    const otherGet = await fetch(`${baseUrl}/api/projects/${created.id}`, {
      headers: { Cookie: otherCookie },
    });
    assert.equal(otherGet.status, 404);

    // Admin can list and open
    const list = await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: adminCookie } }).then((r) => r.json());
    assert.equal(list.projects.length, 1);
    assert.equal(list.projects[0].id, created.id);

    const opened = await fetch(`${baseUrl}/api/projects/${created.id}`, {
      headers: { Cookie: adminCookie },
    }).then((r) => r.json());
    assert.equal(opened.data.formationId, "symphonic");

    // Optimistic conflict detection
    const staleUpdate = await fetch(`${baseUrl}/api/projects/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: "Concerto Aggiornato",
        data: SAMPLE_PROJECT,
        expectedUpdatedAt: created.updatedAt - 1000,
      }),
    });
    assert.equal(staleUpdate.status, 409);

    // Valid update
    const okUpdate = await fetch(`${baseUrl}/api/projects/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: "Concerto Aggiornato",
        data: SAMPLE_PROJECT,
        expectedUpdatedAt: created.updatedAt,
      }),
    });
    assert.equal(okUpdate.status, 200);

    // Save & load presets
    const pSave = await fetch(`${baseUrl}/api/presets`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ lib: { formations: [{ id: "custom1" }], layouts: [], stages: [] } }),
    });
    assert.equal(pSave.status, 200);

    const pLoad = await fetch(`${baseUrl}/api/presets`, { headers: { Cookie: adminCookie } }).then((r) => r.json());
    assert.equal(pLoad.lib.formations[0].id, "custom1");

    // Telemetry events
    const evOk = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ eventType: "page_view", lang: "it" }),
    });
    assert.equal(evOk.status, 204);

    const evPdf = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ eventType: "export_pdf", lang: "it", meta: { musicianCount: 45 } }),
    });
    assert.equal(evPdf.status, 204);

    const evBad = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "evil_event" }),
    });
    assert.equal(evBad.status, 400);

    // Admin stats & exports
    const stats = await fetch(`${baseUrl}/api/admin/stats?days=30`, {
      headers: { Cookie: adminCookie },
    }).then((r) => r.json());
    assert.ok(stats.summary.totalUsers >= 2);
    assert.ok(stats.summary.totalProjects >= 1);
    assert.ok(stats.summary.periodPageViews >= 1);
    assert.ok(stats.summary.periodPdfExports >= 1);
    assert.ok(stats.dailySeries.length >= 1);

    const csvRes = await fetch(`${baseUrl}/api/admin/export?format=csv&days=30`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(csvRes.status, 200);
    const csvTxt = await csvRes.text();
    assert.match(csvTxt, /^id,timestamp_iso,event_type/);
    assert.match(csvTxt, /export_pdf/);

    // Delete project
    const delRes = await fetch(`${baseUrl}/api/projects/${created.id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    assert.equal(delRes.status, 204);

    // Logout invalidates session
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    assert.equal(logoutRes.status, 200);

    const meAfterLogout = await fetch(`${baseUrl}/auth/me`, {
      headers: { Cookie: adminCookie },
    }).then((r) => r.json());
    assert.equal(meAfterLogout.authenticated, false);
  });

  it("supports organizations, org-admin member management, pre-invite linking, and shared org projects", async () => {
    // /login redirects to /?login=1
    const loginPage = await fetch(`${baseUrl}/login`, { redirect: "manual" });
    assert.equal(loginPage.status, 302);
    assert.equal(loginPage.headers.get("location"), "/?login=1");

    // Super-Admin login
    const superCookie = extractCookies(
      await fetch(`${baseUrl}/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "admin@test.local", name: "Super Admin" }),
      })
    );

    // Normal user cannot create org
    const outsiderCookie = extractCookies(
      await fetch(`${baseUrl}/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "outsider@test.local", name: "Outsider" }),
      })
    );
    const forbiddenCreate = await fetch(`${baseUrl}/api/orgs`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: outsiderCookie },
      body: JSON.stringify({ name: "Banda Vietata" }),
    });
    assert.equal(forbiddenCreate.status, 403);

    // Super-Admin creates org with initial org admin (pre-invited before first login)
    const orgRes = await fetch(`${baseUrl}/api/orgs`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({ name: "Banda Civica", adminEmail: "orgadmin@test.local" }),
    });
    assert.equal(orgRes.status, 201);
    const org = await orgRes.json();

    // Org Admin logs in -> automatically linked to Banda Civica as admin
    const orgAdminCookie = extractCookies(
      await fetch(`${baseUrl}/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "orgadmin@test.local", name: "Org Admin" }),
      })
    );
    const meOrgAdmin = await fetch(`${baseUrl}/auth/me`, { headers: { Cookie: orgAdminCookie } }).then((r) => r.json());
    assert.equal(meOrgAdmin.organizations.length, 1);
    assert.equal(meOrgAdmin.organizations[0].id, org.id);
    assert.equal(meOrgAdmin.organizations[0].role, "admin");

    // Org Admin cannot remove themselves as the last admin
    const lastAdminDel = await fetch(
      `${baseUrl}/api/orgs/${org.id}/members/${encodeURIComponent("orgadmin@test.local")}`,
      { method: "DELETE", headers: { Cookie: orgAdminCookie } }
    );
    assert.equal(lastAdminDel.status, 400);

    // Org Admin adds a member by email (before that member ever logs in)
    const addMem = await fetch(`${baseUrl}/api/orgs/${org.id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: orgAdminCookie },
      body: JSON.stringify({ email: "player@test.local", role: "member" }),
    });
    assert.equal(addMem.status, 201);

    // Org Admin creates a shared project in the organization
    const sharedProj = await fetch(`${baseUrl}/api/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: orgAdminCookie },
      body: JSON.stringify({ name: "Concerto Estivo", data: SAMPLE_PROJECT, orgId: org.id }),
    }).then((r) => r.json());
    assert.equal(sharedProj.orgId, org.id);

    // Pre-invited member logs in -> sees org & shared project, can edit it, cannot manage members
    const playerCookie = extractCookies(
      await fetch(`${baseUrl}/auth/dev-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "player@test.local", name: "Musicista" }),
      })
    );
    const mePlayer = await fetch(`${baseUrl}/auth/me`, { headers: { Cookie: playerCookie } }).then((r) => r.json());
    assert.equal(mePlayer.organizations.length, 1);
    assert.equal(mePlayer.organizations[0].role, "member");

    const playerOrgList = await fetch(`${baseUrl}/api/projects?orgId=${org.id}`, {
      headers: { Cookie: playerCookie },
    }).then((r) => r.json());
    assert.equal(playerOrgList.projects.length, 1);
    assert.equal(playerOrgList.projects[0].id, sharedProj.id);

    const playerEdit = await fetch(`${baseUrl}/api/projects/${sharedProj.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: playerCookie },
      body: JSON.stringify({ name: "Concerto Estivo v2", data: SAMPLE_PROJECT }),
    });
    assert.equal(playerEdit.status, 200);
    const edited = await playerEdit.json();
    assert.equal(edited.updatedByEmail, "player@test.local");

    // Member cannot add other members
    const memberAddForbidden = await fetch(`${baseUrl}/api/orgs/${org.id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: playerCookie },
      body: JSON.stringify({ email: "outsider@test.local", role: "member" }),
    });
    assert.equal(memberAddForbidden.status, 403);

    // Outsider cannot see org projects or members
    assert.equal((await fetch(`${baseUrl}/api/projects?orgId=${org.id}`, { headers: { Cookie: outsiderCookie } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/api/projects/${sharedProj.id}`, { headers: { Cookie: outsiderCookie } })).status, 404);
    assert.equal((await fetch(`${baseUrl}/api/orgs/${org.id}/members`, { headers: { Cookie: outsiderCookie } })).status, 403);

    // Org Admin removes member -> member loses access
    const remMem = await fetch(
      `${baseUrl}/api/orgs/${org.id}/members/${encodeURIComponent("player@test.local")}`,
      { method: "DELETE", headers: { Cookie: orgAdminCookie } }
    );
    assert.equal(remMem.status, 204);
    assert.equal((await fetch(`${baseUrl}/api/projects?orgId=${org.id}`, { headers: { Cookie: playerCookie } })).status, 403);

    // Supports @localhost admin emails in dev mode and rejects invalid emails without creating orphan orgs
    const beforeCount = (await fetch(`${baseUrl}/api/orgs?all=1`, { headers: { Cookie: superCookie } }).then((r) => r.json())).organizations.length;
    const badOrg = await fetch(`${baseUrl}/api/orgs`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({ name: "Orphan Test", adminEmail: "not-an-email" }),
    });
    assert.equal(badOrg.status, 400);
    const afterBadCount = (await fetch(`${baseUrl}/api/orgs?all=1`, { headers: { Cookie: superCookie } }).then((r) => r.json())).organizations.length;
    assert.equal(afterBadCount, beforeCount);

    const localOrg = await fetch(`${baseUrl}/api/orgs`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({ name: "Banda Locale", adminEmail: "admin@localhost" }),
    });
    assert.equal(localOrg.status, 201);

    // Organization-level analytics: send org-scoped PDF event and verify breakdown + org filter + CSV
    const orgPdf = await fetch(`${baseUrl}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: orgAdminCookie },
      body: JSON.stringify({ eventType: "export_pdf", orgId: org.id, lang: "it" }),
    });
    assert.equal(orgPdf.status, 204);

    const orgStats = await fetch(`${baseUrl}/api/admin/stats?days=30&orgId=${org.id}`, {
      headers: { Cookie: superCookie },
    }).then((r) => r.json());
    assert.equal(orgStats.orgFilter, org.id);
    assert.ok(orgStats.summary.periodPdfExports >= 1);
    assert.ok(orgStats.summary.periodProjectSaves >= 2);
    const bandaRow = orgStats.organizationStats.find((o) => o.id === org.id);
    assert.ok(bandaRow);
    assert.equal(bandaRow.name, "Banda Civica");
    assert.ok(bandaRow.period_pdf_exports >= 1);
    assert.ok(bandaRow.project_count >= 1);

    const orgCsv = await fetch(`${baseUrl}/api/admin/export?format=csv&days=30&orgId=${org.id}`, {
      headers: { Cookie: superCookie },
    }).then((r) => r.text());
    assert.match(orgCsv, /org_id,org_name/);
    assert.match(orgCsv, /Banda Civica/);
  });
});
