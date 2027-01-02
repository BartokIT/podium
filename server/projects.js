"use strict";

const crypto = require("crypto");
const express = require("express");
const { recordEvent, detectDeviceType, getOrCreateVisitorId } = require("./analytics");
const { isOrgMember } = require("./organizations");

function cleanProjectName(raw) {
  return String(raw || "")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

function extractProjectMeta(data) {
  if (!data || typeof data !== "object") return null;
  if (!data.stage || typeof data.stage.w !== "number" || !Array.isArray(data.musicians)) {
    return null;
  }
  return {
    musicianCount: data.musicians.length,
    formationId: typeof data.formationId === "string" ? data.formationId.slice(0, 80) : "",
    layoutId: typeof data.layoutId === "string" ? data.layoutId.slice(0, 80) : "",
  };
}

function canAccessProject(db, project, user) {
  if (!project || !user) return false;
  if (project.org_id) {
    return isOrgMember(db, project.org_id, user);
  }
  return project.user_id === user.id;
}

function createProjectsRouter({ db, config, requireAuth }) {
  const router = express.Router();

  // List projects: personal (default) or for a specific organization (?orgId=...)
  router.get("/api/projects", requireAuth, (req, res) => {
    const orgId = req.query.orgId && req.query.orgId !== "personal" ? String(req.query.orgId) : null;

    let rows;
    if (orgId) {
      if (!isOrgMember(db, orgId, req.user)) {
        return res.status(403).json({ error: "forbidden" });
      }
      rows = db
        .prepare(
          `SELECT id, org_id, name, musician_count, formation_id, layout_id, updated_by_email, created_at, updated_at
           FROM projects
           WHERE org_id = ?
           ORDER BY updated_at DESC
           LIMIT 200`
        )
        .all(orgId);
    } else {
      rows = db
        .prepare(
          `SELECT id, org_id, name, musician_count, formation_id, layout_id, updated_by_email, created_at, updated_at
           FROM projects
           WHERE user_id = ? AND org_id IS NULL
           ORDER BY updated_at DESC
           LIMIT 200`
        )
        .all(req.user.id);
    }

    return res.json({
      orgId,
      projects: rows.map((r) => ({
        id: r.id,
        orgId: r.org_id || null,
        name: r.name,
        musicianCount: r.musician_count,
        formationId: r.formation_id,
        layoutId: r.layout_id,
        updatedByEmail: r.updated_by_email || "",
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  });

  // Get a single project (personal or org-shared)
  router.get("/api/projects/:id", requireAuth, (req, res) => {
    const row = db
      .prepare(
        `SELECT id, user_id, org_id, name, data, musician_count, formation_id, layout_id, updated_by_email, created_at, updated_at
         FROM projects
         WHERE id = ?`
      )
      .get(req.params.id);

    if (!row || !canAccessProject(db, row, req.user)) {
      return res.status(404).json({ error: "not_found" });
    }

    recordEvent(db, {
      eventType: "project_open",
      userId: req.user.id,
      orgId: row.org_id || null,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: { projectId: row.id, formationId: row.formation_id, musicianCount: row.musician_count },
    });

    let parsed = null;
    try {
      parsed = JSON.parse(row.data);
    } catch (_) {
      return res.status(500).json({ error: "corrupt_project" });
    }

    return res.json({
      id: row.id,
      orgId: row.org_id || null,
      name: row.name,
      data: parsed,
      musicianCount: row.musician_count,
      formationId: row.formation_id,
      layoutId: row.layout_id,
      updatedByEmail: row.updated_by_email || "",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  });

  // Create a new project (personal or inside an organization)
  router.post("/api/projects", requireAuth, (req, res) => {
    const body = req.body || {};
    const name = cleanProjectName(body.name) || "Progetto";
    const meta = extractProjectMeta(body.data);
    if (!meta) {
      return res.status(400).json({ error: "invalid_project" });
    }

    const orgId = body.orgId && body.orgId !== "personal" ? String(body.orgId) : null;
    if (orgId) {
      const orgExists = db.prepare(`SELECT id FROM organizations WHERE id = ?`).get(orgId);
      if (!orgExists) return res.status(404).json({ error: "org_not_found" });
      if (!isOrgMember(db, orgId, req.user)) {
        return res.status(403).json({ error: "forbidden" });
      }
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    const serialized = JSON.stringify(body.data);

    db.prepare(
      `INSERT INTO projects (id, user_id, org_id, name, data, musician_count, formation_id, layout_id, updated_by_email, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.user.id,
      orgId,
      name,
      serialized,
      meta.musicianCount,
      meta.formationId,
      meta.layoutId,
      req.user.email,
      now,
      now
    );

    recordEvent(db, {
      eventType: "project_save",
      userId: req.user.id,
      orgId,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: { projectId: id, formationId: meta.formationId, layoutId: meta.layoutId, musicianCount: meta.musicianCount },
    });

    return res.status(201).json({
      id,
      orgId,
      name,
      musicianCount: meta.musicianCount,
      formationId: meta.formationId,
      layoutId: meta.layoutId,
      updatedByEmail: req.user.email,
      createdAt: now,
      updatedAt: now,
    });
  });

  // Update an existing project (with optional optimistic conflict check)
  router.put("/api/projects/:id", requireAuth, (req, res) => {
    const existing = db
      .prepare(`SELECT id, user_id, org_id, updated_at FROM projects WHERE id = ?`)
      .get(req.params.id);

    if (!existing || !canAccessProject(db, existing, req.user)) {
      return res.status(404).json({ error: "not_found" });
    }

    const body = req.body || {};
    if (
      !body.force &&
      typeof body.expectedUpdatedAt === "number" &&
      existing.updated_at !== body.expectedUpdatedAt
    ) {
      return res.status(409).json({
        error: "conflict",
        remoteUpdatedAt: existing.updated_at,
      });
    }

    const name = cleanProjectName(body.name) || "Progetto";
    const meta = extractProjectMeta(body.data);
    if (!meta) {
      return res.status(400).json({ error: "invalid_project" });
    }

    const now = Date.now();
    const serialized = JSON.stringify(body.data);

    db.prepare(
      `UPDATE projects
       SET name = ?, data = ?, musician_count = ?, formation_id = ?, layout_id = ?, updated_by_email = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      name,
      serialized,
      meta.musicianCount,
      meta.formationId,
      meta.layoutId,
      req.user.email,
      now,
      existing.id
    );

    recordEvent(db, {
      eventType: "project_save",
      userId: req.user.id,
      orgId: existing.org_id || null,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: {
        projectId: existing.id,
        formationId: meta.formationId,
        layoutId: meta.layoutId,
        musicianCount: meta.musicianCount,
      },
    });

    return res.json({
      id: existing.id,
      orgId: existing.org_id || null,
      name,
      musicianCount: meta.musicianCount,
      formationId: meta.formationId,
      layoutId: meta.layoutId,
      updatedByEmail: req.user.email,
      updatedAt: now,
    });
  });

  // Delete a project
  router.delete("/api/projects/:id", requireAuth, (req, res) => {
    const existing = db
      .prepare(`SELECT id, user_id, org_id FROM projects WHERE id = ?`)
      .get(req.params.id);

    if (!existing || !canAccessProject(db, existing, req.user)) {
      return res.status(404).json({ error: "not_found" });
    }

    db.prepare(`DELETE FROM projects WHERE id = ?`).run(existing.id);

    recordEvent(db, {
      eventType: "project_delete",
      userId: req.user.id,
      orgId: existing.org_id || null,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
      meta: { projectId: existing.id },
    });

    return res.status(204).end();
  });

  // Get user's custom presets library
  router.get("/api/presets", requireAuth, (req, res) => {
    const row = db
      .prepare(`SELECT data, updated_at FROM user_presets WHERE user_id = ?`)
      .get(req.user.id);

    if (!row) {
      return res.status(404).json({ error: "not_found" });
    }

    recordEvent(db, {
      eventType: "presets_load",
      userId: req.user.id,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
    });

    try {
      return res.json({ lib: JSON.parse(row.data), updatedAt: row.updated_at });
    } catch (_) {
      return res.status(500).json({ error: "corrupt_presets" });
    }
  });

  // Save user's custom presets library
  router.put("/api/presets", requireAuth, (req, res) => {
    const lib = req.body && req.body.lib;
    if (!lib || typeof lib !== "object") {
      return res.status(400).json({ error: "invalid_presets" });
    }
    const now = Date.now();
    db.prepare(
      `INSERT INTO user_presets (user_id, data, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    ).run(req.user.id, JSON.stringify(lib), now);

    recordEvent(db, {
      eventType: "presets_save",
      userId: req.user.id,
      visitorId: getOrCreateVisitorId(req, res, config.isProd),
      deviceType: detectDeviceType(req.headers["user-agent"]),
    });

    return res.json({ ok: true, updatedAt: now });
  });

  return router;
}

module.exports = { createProjectsRouter };
