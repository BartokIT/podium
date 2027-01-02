"use strict";

const crypto = require("crypto");
const fs = require("fs");
const express = require("express");
const rateLimit = require("express-rate-limit");

const ALLOWED_CLIENT_EVENTS = new Set([
  "page_view",
  "export_pdf",
  "export_json",
  "import_json",
  "formation_apply",
  "lang_change",
  "drive_save",
  "drive_open",
]);

function detectDeviceType(ua) {
  const s = String(ua || "").toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(s)) return "tablet";
  if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(s)) return "mobile";
  return "desktop";
}

function getOrCreateVisitorId(req, res, isProd) {
  let vid = req.cookies && req.cookies.podium_vid;
  if (!vid || typeof vid !== "string" || vid.length > 64) {
    vid = crypto.randomBytes(12).toString("hex");
    res.cookie("podium_vid", vid, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      maxAge: 365 * 24 * 60 * 60 * 1000,
      path: "/",
    });
  }
  return vid;
}

function sanitizeMeta(meta) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return "{}";
  const clean = {};
  const allowedKeys = ["formationId", "layoutId", "musicianCount", "lang", "fromLang", "projectId", "orgId"];
  for (const k of allowedKeys) {
    if (meta[k] !== undefined && meta[k] !== null) {
      const v = meta[k];
      if (typeof v === "string") clean[k] = v.slice(0, 80);
      else if (typeof v === "number" && Number.isFinite(v)) clean[k] = v;
      else if (typeof v === "boolean") clean[k] = v;
    }
  }
  return JSON.stringify(clean);
}

function recordEvent(
  db,
  { eventType, userId = null, orgId = null, visitorId = "", lang = "", deviceType = "desktop", meta = {} }
) {
  try {
    const cleanOrg = orgId && typeof orgId === "string" ? orgId.slice(0, 64) : null;
    db.prepare(
      `INSERT INTO events (ts, event_type, user_id, org_id, visitor_id, lang, device_type, meta)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      Date.now(),
      String(eventType).slice(0, 40),
      userId || null,
      cleanOrg,
      String(visitorId || "").slice(0, 64),
      String(lang || "").slice(0, 10),
      String(deviceType || "desktop").slice(0, 20),
      typeof meta === "string" ? meta : sanitizeMeta(meta)
    );
  } catch (err) {
    console.error("[analytics] recordEvent error:", err.message);
  }
}

function parseDaysParam(raw) {
  if (raw === "all") return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n <= 0) return 30;
  return Math.min(n, 3650);
}

function parseOrgFilter(raw) {
  const s = String(raw || "").trim();
  if (!s || s === "all") return { mode: "all", orgId: null };
  if (s === "personal") return { mode: "personal", orgId: null };
  return { mode: "org", orgId: s.slice(0, 64) };
}

function buildOrgWhere(filter, alias) {
  const col = alias ? `${alias}.org_id` : "org_id";
  if (filter.mode === "personal") return { sql: ` AND ${col} IS NULL`, params: [] };
  if (filter.mode === "org") return { sql: ` AND ${col} = ?`, params: [filter.orgId] };
  return { sql: "", params: [] };
}

function buildStats(db, { days, orgFilter = { mode: "all", orgId: null }, sqlitePath }) {
  const now = Date.now();
  const since = days ? now - days * 24 * 60 * 60 * 1000 : 0;
  const since7d = now - 7 * 24 * 60 * 60 * 1000;
  const since30d = now - 30 * 24 * 60 * 60 * 1000;

  const evW = buildOrgWhere(orgFilter, "");
  const evWAlias = buildOrgWhere(orgFilter, "e");
  const projW = buildOrgWhere(orgFilter, "");

  const totalUsers =
    orgFilter.mode === "org"
      ? db.prepare(`SELECT COUNT(*) AS c FROM organization_members WHERE org_id = ?`).get(orgFilter.orgId).c
      : db.prepare(`SELECT COUNT(*) AS c FROM users`).get().c;

  const activeSessions =
    orgFilter.mode === "org"
      ? db
          .prepare(
            `SELECT COUNT(DISTINCT s.sid) AS c
             FROM sessions s
             JOIN organization_members m ON m.user_id = s.user_id
             WHERE m.org_id = ? AND s.expires_at > ?`
          )
          .get(orgFilter.orgId, now).c
      : db.prepare(`SELECT COUNT(*) AS c FROM sessions WHERE expires_at > ?`).get(now).c;

  const totalProjects = db
    .prepare(`SELECT COUNT(*) AS c FROM projects WHERE 1=1${projW.sql}`)
    .get(...projW.params).c;

  const totalOrganizations = db.prepare(`SELECT COUNT(*) AS c FROM organizations`).get().c;
  const totalPresets = db.prepare(`SELECT COUNT(*) AS c FROM user_presets`).get().c;

  const activeUsers7d = db
    .prepare(
      `SELECT COUNT(DISTINCT user_id) AS c FROM events WHERE user_id IS NOT NULL AND ts >= ?${evW.sql}`
    )
    .get(since7d, ...evW.params).c;
  const activeUsers30d = db
    .prepare(
      `SELECT COUNT(DISTINCT user_id) AS c FROM events WHERE user_id IS NOT NULL AND ts >= ?${evW.sql}`
    )
    .get(since30d, ...evW.params).c;

  const periodEvents = db
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE ts >= ?${evW.sql}`)
    .get(since, ...evW.params).c;
  const periodPageViews = db
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE event_type = 'page_view' AND ts >= ?${evW.sql}`)
    .get(since, ...evW.params).c;
  const periodUniqueVisitors = db
    .prepare(
      `SELECT COUNT(DISTINCT COALESCE(user_id, NULLIF(visitor_id, ''))) AS c
       FROM events WHERE ts >= ?${evW.sql}`
    )
    .get(since, ...evW.params).c;
  const periodPdfExports = db
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE event_type = 'export_pdf' AND ts >= ?${evW.sql}`)
    .get(since, ...evW.params).c;
  const periodProjectSaves = db
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE event_type = 'project_save' AND ts >= ?${evW.sql}`)
    .get(since, ...evW.params).c;
  const periodLogins = db
    .prepare(`SELECT COUNT(*) AS c FROM events WHERE event_type = 'login' AND ts >= ?${evW.sql}`)
    .get(since, ...evW.params).c;

  const dailySeries = db
    .prepare(
      `SELECT
         strftime('%Y-%m-%d', ts / 1000, 'unixepoch') AS day,
         COUNT(*) AS events,
         SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS page_views,
         SUM(CASE WHEN event_type = 'login' THEN 1 ELSE 0 END) AS logins,
         SUM(CASE WHEN event_type = 'project_save' THEN 1 ELSE 0 END) AS project_saves,
         SUM(CASE WHEN event_type = 'export_pdf' THEN 1 ELSE 0 END) AS pdf_exports,
         COUNT(DISTINCT COALESCE(user_id, NULLIF(visitor_id, ''))) AS unique_visitors
       FROM events
       WHERE ts >= ?${evW.sql}
       GROUP BY day
       ORDER BY day ASC`
    )
    .all(since, ...evW.params);

  const eventBreakdown = db
    .prepare(
      `SELECT event_type, COUNT(*) AS count
       FROM events
       WHERE ts >= ?${evW.sql}
       GROUP BY event_type
       ORDER BY count DESC`
    )
    .all(since, ...evW.params);

  const languages = db
    .prepare(
      `SELECT COALESCE(NULLIF(lang, ''), 'unknown') AS lang, COUNT(*) AS count
       FROM events
       WHERE ts >= ? AND event_type = 'page_view'${evW.sql}
       GROUP BY lang
       ORDER BY count DESC
       LIMIT 12`
    )
    .all(since, ...evW.params);

  const devices = db
    .prepare(
      `SELECT COALESCE(NULLIF(device_type, ''), 'desktop') AS device_type, COUNT(*) AS count
       FROM events
       WHERE ts >= ? AND event_type = 'page_view'${evW.sql}
       GROUP BY device_type
       ORDER BY count DESC`
    )
    .all(since, ...evW.params);

  const topFormations = db
    .prepare(
      `SELECT formation_id, COUNT(*) AS count
       FROM projects
       WHERE formation_id != ''${projW.sql}
       GROUP BY formation_id
       ORDER BY count DESC
       LIMIT 10`
    )
    .all(...projW.params);

  // Per-organization usage statistics
  const organizationStats = db
    .prepare(
      `SELECT
         o.id,
         o.name,
         (SELECT COUNT(*) FROM organization_members m WHERE m.org_id = o.id) AS member_count,
         (SELECT COUNT(*) FROM projects p WHERE p.org_id = o.id) AS project_count,
         (SELECT COUNT(*) FROM events e WHERE e.org_id = o.id AND e.ts >= ?) AS period_events,
         (SELECT COUNT(DISTINCT e.user_id) FROM events e WHERE e.org_id = o.id AND e.user_id IS NOT NULL AND e.ts >= ?) AS active_members,
         (SELECT COUNT(*) FROM events e WHERE e.org_id = o.id AND e.event_type = 'project_save' AND e.ts >= ?) AS period_saves,
         (SELECT COUNT(*) FROM events e WHERE e.org_id = o.id AND e.event_type = 'export_pdf' AND e.ts >= ?) AS period_pdf_exports,
         (SELECT MAX(e.ts) FROM events e WHERE e.org_id = o.id) AS last_activity_at
       FROM organizations o
       ORDER BY period_events DESC, project_count DESC, o.name COLLATE NOCASE ASC`
    )
    .all(since, since, since, since);

  const recentUsers =
    orgFilter.mode === "org"
      ? db
          .prepare(
            `SELECT
               u.id, u.email, u.name, u.picture, u.created_at, u.last_login_at,
               (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id AND p.org_id = ?) AS project_count,
               (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions
             FROM organization_members m
             JOIN users u ON u.id = m.user_id OR u.email = m.email
             WHERE m.org_id = ?
             ORDER BY u.last_login_at DESC
             LIMIT 50`
          )
          .all(orgFilter.orgId, now, orgFilter.orgId)
      : db
          .prepare(
            `SELECT
               u.id, u.email, u.name, u.picture, u.created_at, u.last_login_at,
               (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id) AS project_count,
               (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS active_sessions
             FROM users u
             ORDER BY u.last_login_at DESC
             LIMIT 50`
          )
          .all(now);

  const recentEvents = db
    .prepare(
      `SELECT e.id, e.ts, e.event_type, e.lang, e.device_type, e.meta, e.org_id,
              u.email AS user_email, o.name AS org_name
       FROM events e
       LEFT JOIN users u ON u.id = e.user_id
       LEFT JOIN organizations o ON o.id = e.org_id
       WHERE e.ts >= ?${evWAlias.sql}
       ORDER BY e.ts DESC
       LIMIT 40`
    )
    .all(since, ...evWAlias.params);

  let dbSizeBytes = 0;
  if (sqlitePath && sqlitePath !== ":memory:") {
    try {
      dbSizeBytes = fs.statSync(sqlitePath).size;
    } catch (_) {
      dbSizeBytes = 0;
    }
  }

  return {
    generatedAt: now,
    periodDays: days,
    orgFilter: orgFilter.mode === "org" ? orgFilter.orgId : orgFilter.mode,
    summary: {
      totalUsers,
      activeUsers7d,
      activeUsers30d,
      activeSessions,
      totalProjects,
      totalOrganizations,
      totalPresets,
      periodEvents,
      periodPageViews,
      periodUniqueVisitors,
      periodPdfExports,
      periodProjectSaves,
      periodLogins,
      dbSizeBytes,
    },
    organizationStats,
    dailySeries,
    eventBreakdown,
    languages,
    devices,
    topFormations,
    recentUsers,
    recentEvents,
  };
}

function csvEscape(v) {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function createAnalyticsRouter({ db, config, requireAdmin }) {
  const router = express.Router();

  const eventsLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Client-side telemetry endpoint
  router.post("/api/events", eventsLimiter, (req, res) => {
    const body = req.body || {};
    const eventType = String(body.eventType || "").trim();
    if (!ALLOWED_CLIENT_EVENTS.has(eventType)) {
      return res.status(400).json({ error: "invalid_event_type" });
    }
    const visitorId = getOrCreateVisitorId(req, res, config.isProd);
    const lang = String(body.lang || "").trim().slice(0, 10);
    const deviceType = detectDeviceType(req.headers["user-agent"]);

    let orgId = null;
    if (body.orgId && typeof body.orgId === "string" && req.user) {
      const candidate = body.orgId.trim().slice(0, 64);
      const exists = db.prepare(`SELECT id FROM organizations WHERE id = ?`).get(candidate);
      if (exists) orgId = exists.id;
    }

    recordEvent(db, {
      eventType,
      userId: req.user ? req.user.id : null,
      orgId,
      visitorId,
      lang,
      deviceType,
      meta: body.meta,
    });
    return res.status(204).end();
  });

  // Admin stats JSON (supports ?days=30&orgId=all|personal|<id>)
  router.get("/api/admin/stats", requireAdmin, (req, res) => {
    const days = parseDaysParam(req.query.days);
    const orgFilter = parseOrgFilter(req.query.orgId);
    const stats = buildStats(db, { days, orgFilter, sqlitePath: config.sqlitePath });
    return res.json(stats);
  });

  // Admin export JSON or CSV
  router.get("/api/admin/export", requireAdmin, (req, res) => {
    const days = parseDaysParam(req.query.days);
    const orgFilter = parseOrgFilter(req.query.orgId);
    const format = String(req.query.format || "json").toLowerCase();
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === "csv") {
      const since = days ? Date.now() - days * 24 * 60 * 60 * 1000 : 0;
      const evWAlias = buildOrgWhere(orgFilter, "e");
      const rows = db
        .prepare(
          `SELECT e.id, e.ts, e.event_type, u.email AS user_email, e.org_id, o.name AS org_name,
                  e.visitor_id, e.lang, e.device_type, e.meta
           FROM events e
           LEFT JOIN users u ON u.id = e.user_id
           LEFT JOIN organizations o ON o.id = e.org_id
           WHERE e.ts >= ?${evWAlias.sql}
           ORDER BY e.ts DESC
           LIMIT 50000`
        )
        .all(since, ...evWAlias.params);
      const header = "id,timestamp_iso,event_type,user_email,org_id,org_name,visitor_id,lang,device_type,meta";
      const lines = rows.map((r) =>
        [
          r.id,
          new Date(r.ts).toISOString(),
          r.event_type,
          r.user_email || "",
          r.org_id || "",
          r.org_name || "",
          r.visitor_id || "",
          r.lang || "",
          r.device_type || "",
          r.meta || "{}",
        ]
          .map(csvEscape)
          .join(",")
      );
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="podium-events-${stamp}.csv"`);
      return res.send([header, ...lines].join("\n"));
    }

    const stats = buildStats(db, { days, orgFilter, sqlitePath: config.sqlitePath });
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="podium-stats-${stamp}.json"`);
    return res.send(JSON.stringify(stats, null, 2));
  });

  return router;
}

module.exports = {
  createAnalyticsRouter,
  recordEvent,
  detectDeviceType,
  getOrCreateVisitorId,
};
