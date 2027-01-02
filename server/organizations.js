"use strict";

const crypto = require("crypto");
const express = require("express");
const { recordEvent, detectDeviceType, getOrCreateVisitorId } = require("./analytics");

function cleanOrgName(raw) {
  return String(raw || "").replace(/\s+/g, " ").trim().slice(0, 80);
}

function makeSlug(name) {
  const base = cleanOrgName(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "org";
  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
}

function cleanEmail(raw) {
  const e = String(raw || "").trim().toLowerCase();
  if (!/^[^\s@]+@([^\s@]+\.[^\s@]+|localhost)$/.test(e) || e.length > 200) return "";
  return e;
}

function getMembership(db, orgId, user) {
  if (!user) return null;
  return db
    .prepare(
      `SELECT org_id, email, user_id, role
       FROM organization_members
       WHERE org_id = ? AND (user_id = ? OR email = ?)`
    )
    .get(orgId, user.id, user.email.toLowerCase());
}

function isOrgMember(db, orgId, user) {
  if (!user) return false;
  if (user.isAdmin) return true;
  return Boolean(getMembership(db, orgId, user));
}

function isOrgAdmin(db, orgId, user) {
  if (!user) return false;
  if (user.isAdmin) return true;
  const m = getMembership(db, orgId, user);
  return Boolean(m && m.role === "admin");
}

function getUserOrganizations(db, user) {
  if (!user) return [];
  const rows = db
    .prepare(
      `SELECT
         o.id, o.name, o.slug, o.created_at,
         m.role,
         (SELECT COUNT(*) FROM organization_members m2 WHERE m2.org_id = o.id) AS member_count,
         (SELECT COUNT(*) FROM projects p WHERE p.org_id = o.id) AS project_count
       FROM organization_members m
       JOIN organizations o ON o.id = m.org_id
       WHERE m.user_id = ? OR m.email = ?
       ORDER BY o.name COLLATE NOCASE ASC`
    )
    .all(user.id, user.email.toLowerCase());

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    role: r.role,
    memberCount: r.member_count,
    projectCount: r.project_count,
    createdAt: r.created_at,
  }));
}

function createOrganizationsRouter({ db, config, requireAuth, requireAdmin }) {
  const router = express.Router();

  // List organizations (all for Super-Admin when ?all=1, otherwise user's own orgs)
  router.get("/api/orgs", requireAuth, (req, res) => {
    if (req.query.all === "1" && req.user.isAdmin) {
      const rows = db
        .prepare(
          `SELECT
             o.id, o.name, o.slug, o.created_at,
             (SELECT COUNT(*) FROM organization_members m WHERE m.org_id = o.id) AS member_count,
             (SELECT COUNT(*) FROM projects p WHERE p.org_id = o.id) AS project_count
           FROM organizations o
           ORDER BY o.created_at DESC`
        )
        .all();
      return res.json({
        organizations: rows.map((r) => ({
          id: r.id,
          name: r.name,
          slug: r.slug,
          role: "admin",
          memberCount: r.member_count,
          projectCount: r.project_count,
          createdAt: r.created_at,
        })),
      });
    }
    return res.json({ organizations: getUserOrganizations(db, req.user) });
  });

  // Create organization (Super-Admin only)
  router.post("/api/orgs", requireAdmin, (req, res) => {
    const body = req.body || {};
    const name = cleanOrgName(body.name);
    if (!name) return res.status(400).json({ error: "invalid_name" });

    // Validate initial adminEmail BEFORE inserting anything
    const rawAdminEmail = String(body.adminEmail || "").trim();
    const initialEmail = rawAdminEmail ? cleanEmail(rawAdminEmail) : req.user.email.toLowerCase();
    if (rawAdminEmail && !initialEmail) {
      return res.status(400).json({ error: "invalid_email" });
    }

    const id = crypto.randomUUID();
    const slug = makeSlug(name);
    const now = Date.now();

    const createTx = db.transaction(() => {
      db.prepare(
        `INSERT INTO organizations (id, name, slug, created_at, created_by)
         VALUES (?, ?, ?, ?, ?)`
      ).run(id, name, slug, now, req.user.id);

      if (initialEmail) {
        const existingUser = db.prepare(`SELECT id FROM users WHERE email = ?`).get(initialEmail);
        db.prepare(
          `INSERT OR IGNORE INTO organization_members (org_id, email, user_id, role, added_at, added_by)
           VALUES (?, ?, ?, 'admin', ?, ?)`
        ).run(id, initialEmail, existingUser ? existingUser.id : null, now, req.user.email);
      }
    });
    createTx();

    recordEvent(db, {
      eventType: "org_create",
      userId: req.user.id,
      orgId: id,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: { orgId: id },
    });

    return res.status(201).json({ id, name, slug, createdAt: now });
  });

  // Rename organization (Org Admin or Super-Admin)
  router.patch("/api/orgs/:orgId", requireAuth, (req, res) => {
    const { orgId } = req.params;
    if (!isOrgAdmin(db, orgId, req.user)) {
      return res.status(403).json({ error: "forbidden" });
    }
    const name = cleanOrgName(req.body && req.body.name);
    if (!name) return res.status(400).json({ error: "invalid_name" });

    const info = db.prepare(`UPDATE organizations SET name = ? WHERE id = ?`).run(name, orgId);
    if (info.changes === 0) return res.status(404).json({ error: "not_found" });
    return res.json({ id: orgId, name });
  });

  // Delete organization (Super-Admin only)
  router.delete("/api/orgs/:orgId", requireAdmin, (req, res) => {
    const info = db.prepare(`DELETE FROM organizations WHERE id = ?`).run(req.params.orgId);
    if (info.changes === 0) return res.status(404).json({ error: "not_found" });
    return res.status(204).end();
  });

  // List members of an organization (Org Member or Super-Admin)
  router.get("/api/orgs/:orgId/members", requireAuth, (req, res) => {
    const { orgId } = req.params;
    if (!isOrgMember(db, orgId, req.user)) {
      return res.status(403).json({ error: "forbidden" });
    }
    const org = db.prepare(`SELECT id, name FROM organizations WHERE id = ?`).get(orgId);
    if (!org) return res.status(404).json({ error: "not_found" });

    const rows = db
      .prepare(
        `SELECT
           m.email, m.role, m.user_id, m.added_at, m.added_by,
           u.name, u.picture, u.last_login_at
         FROM organization_members m
         LEFT JOIN users u ON u.id = m.user_id OR u.email = m.email
         WHERE m.org_id = ?
         ORDER BY CASE m.role WHEN 'admin' THEN 0 ELSE 1 END, m.email ASC`
      )
      .all(orgId);

    return res.json({
      org,
      canManage: isOrgAdmin(db, orgId, req.user),
      members: rows.map((r) => ({
        email: r.email,
        role: r.role,
        name: r.name || "",
        picture: r.picture || "",
        joined: Boolean(r.user_id || r.last_login_at),
        addedAt: r.added_at,
        addedBy: r.added_by,
        lastLoginAt: r.last_login_at || null,
      })),
    });
  });

  // Add or update member by email (Org Admin or Super-Admin)
  router.post("/api/orgs/:orgId/members", requireAuth, (req, res) => {
    const { orgId } = req.params;
    if (!isOrgAdmin(db, orgId, req.user)) {
      return res.status(403).json({ error: "forbidden" });
    }
    const org = db.prepare(`SELECT id FROM organizations WHERE id = ?`).get(orgId);
    if (!org) return res.status(404).json({ error: "not_found" });

    const email = cleanEmail(req.body && req.body.email);
    if (!email) return res.status(400).json({ error: "invalid_email" });

    const role = req.body && req.body.role === "admin" ? "admin" : "member";
    const existingUser = db.prepare(`SELECT id, name, picture FROM users WHERE email = ?`).get(email);
    const now = Date.now();

    db.prepare(
      `INSERT INTO organization_members (org_id, email, user_id, role, added_at, added_by)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(org_id, email) DO UPDATE SET
         role = excluded.role,
         user_id = COALESCE(organization_members.user_id, excluded.user_id)`
    ).run(orgId, email, existingUser ? existingUser.id : null, role, now, req.user.email);

    recordEvent(db, {
      eventType: "org_member_add",
      userId: req.user.id,
      orgId,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: { orgId },
    });

    return res.status(201).json({
      email,
      role,
      name: existingUser ? existingUser.name : "",
      joined: Boolean(existingUser),
      addedAt: now,
    });
  });

  // Change member role (Org Admin or Super-Admin)
  router.patch("/api/orgs/:orgId/members/:email", requireAuth, (req, res) => {
    const { orgId } = req.params;
    if (!isOrgAdmin(db, orgId, req.user)) {
      return res.status(403).json({ error: "forbidden" });
    }
    const email = cleanEmail(decodeURIComponent(req.params.email || ""));
    if (!email) return res.status(400).json({ error: "invalid_email" });

    const role = req.body && req.body.role === "admin" ? "admin" : "member";
    const target = db
      .prepare(`SELECT role FROM organization_members WHERE org_id = ? AND email = ?`)
      .get(orgId, email);
    if (!target) return res.status(404).json({ error: "not_found" });

    if (target.role === "admin" && role !== "admin" && !req.user.isAdmin) {
      const adminCount = db
        .prepare(`SELECT COUNT(*) AS c FROM organization_members WHERE org_id = ? AND role = 'admin'`)
        .get(orgId).c;
      if (adminCount <= 1) {
        return res.status(400).json({ error: "last_admin" });
      }
    }

    db.prepare(`UPDATE organization_members SET role = ? WHERE org_id = ? AND email = ?`).run(
      role,
      orgId,
      email
    );
    return res.json({ email, role });
  });

  // Remove member (Org Admin or Super-Admin)
  router.delete("/api/orgs/:orgId/members/:email", requireAuth, (req, res) => {
    const { orgId } = req.params;
    if (!isOrgAdmin(db, orgId, req.user)) {
      return res.status(403).json({ error: "forbidden" });
    }
    const email = cleanEmail(decodeURIComponent(req.params.email || ""));
    if (!email) return res.status(400).json({ error: "invalid_email" });

    const target = db
      .prepare(`SELECT role FROM organization_members WHERE org_id = ? AND email = ?`)
      .get(orgId, email);
    if (!target) return res.status(404).json({ error: "not_found" });

    if (target.role === "admin" && !req.user.isAdmin) {
      const adminCount = db
        .prepare(`SELECT COUNT(*) AS c FROM organization_members WHERE org_id = ? AND role = 'admin'`)
        .get(orgId).c;
      if (adminCount <= 1) {
        return res.status(400).json({ error: "last_admin" });
      }
    }

    db.prepare(`DELETE FROM organization_members WHERE org_id = ? AND email = ?`).run(orgId, email);
    return res.status(204).end();
  });

  return router;
}

module.exports = {
  createOrganizationsRouter,
  getUserOrganizations,
  isOrgMember,
  isOrgAdmin,
};
