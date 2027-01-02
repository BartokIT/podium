"use strict";

const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const { OAuth2Client } = require("google-auth-library");
const { recordEvent, detectDeviceType, getOrCreateVisitorId } = require("./analytics");
const { getUserOrganizations } = require("./organizations");

const SESSION_COOKIE = "podium_sid";
const STATE_COOKIE = "podium_oauth_state";

function hashIp(ip, secret) {
  if (!ip) return "";
  return crypto.createHmac("sha256", secret).update(String(ip)).digest("hex").slice(0, 16);
}

function sanitizeReturnTo(raw) {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  // Only allow relative paths on the same origin
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed;
}

function createAuthModule({ db, config }) {
  const sessionTtlMs = config.sessionTtlDays * 24 * 60 * 60 * 1000;
  const googleAuthEnabled = Boolean(config.googleClientId && config.googleClientSecret);

  function isAdminEmail(email) {
    return config.adminEmails.has(String(email || "").trim().toLowerCase());
  }

  function makeOAuthClient() {
    return new OAuth2Client(
      config.googleClientId,
      config.googleClientSecret,
      `${config.baseUrl}/auth/google/callback`
    );
  }

  function upsertUserAndCreateSession(req, res, profile) {
    const now = Date.now();
    const id = String(profile.sub);
    const email = String(profile.email || "").trim().toLowerCase();
    const name = String(profile.name || email.split("@")[0] || "").slice(0, 120);
    const picture = String(profile.picture || "").slice(0, 500);

    db.prepare(
      `INSERT INTO users (id, email, name, picture, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         email = excluded.email,
         name = excluded.name,
         picture = excluded.picture,
         last_login_at = excluded.last_login_at`
    ).run(id, email, name, picture, now, now);

    // Link any pre-invited organization memberships matching this email
    db.prepare(
      `UPDATE organization_members SET user_id = ? WHERE email = ? AND (user_id IS NULL OR user_id != ?)`
    ).run(id, email, id);

    const sid = crypto.randomBytes(32).toString("hex");
    const expiresAt = now + sessionTtlMs;
    const ua = String(req.headers["user-agent"] || "").slice(0, 300);
    const ipHash = hashIp(req.ip, config.sessionSecret);

    db.prepare(
      `INSERT INTO sessions (sid, user_id, created_at, expires_at, last_seen_at, user_agent, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(sid, id, now, expiresAt, now, ua, ipHash);

    res.cookie(SESSION_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      secure: config.isProd,
      maxAge: sessionTtlMs,
      path: "/",
    });

    const visitorId = getOrCreateVisitorId(req, res, config.isProd);
    recordEvent(db, {
      eventType: "login",
      userId: id,
      visitorId,
      deviceType: detectDeviceType(ua),
    });

    return {
      id,
      email,
      name,
      picture,
      isAdmin: isAdminEmail(email),
    };
  }

  function attachSession(req, res, next) {
    req.user = null;
    req.sessionId = null;

    const sid = req.cookies && req.cookies[SESSION_COOKIE];
    if (!sid || typeof sid !== "string" || sid.length !== 64) {
      return next();
    }

    const now = Date.now();
    const row = db
      .prepare(
        `SELECT s.sid, s.expires_at, s.last_seen_at, u.id, u.email, u.name, u.picture
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.sid = ?`
      )
      .get(sid);

    if (!row || row.expires_at <= now) {
      if (row) {
        db.prepare(`DELETE FROM sessions WHERE sid = ?`).run(sid);
      }
      res.clearCookie(SESSION_COOKIE, { path: "/" });
      return next();
    }

    // Rolling refresh at most once per hour to avoid writing on every static request
    if (now - row.last_seen_at > 60 * 60 * 1000) {
      const newExpiry = now + sessionTtlMs;
      db.prepare(`UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE sid = ?`).run(
        now,
        newExpiry,
        sid
      );
      res.cookie(SESSION_COOKIE, sid, {
        httpOnly: true,
        sameSite: "lax",
        secure: config.isProd,
        maxAge: sessionTtlMs,
        path: "/",
      });
    }

    req.sessionId = row.sid;
    req.user = {
      id: row.id,
      email: row.email,
      name: row.name,
      picture: row.picture,
      isAdmin: isAdminEmail(row.email),
    };
    return next();
  }

  function requireAuth(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: "unauthorized" });
    }
    return next();
  }

  function requireAdmin(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ error: "unauthorized" });
    }
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: "forbidden" });
    }
    return next();
  }

  function pruneExpiredSessions() {
    try {
      db.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).run(Date.now());
    } catch (err) {
      console.error("[auth] pruneExpiredSessions error:", err.message);
    }
  }

  const router = express.Router();
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  router.get("/auth/me", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return res.json({
      authenticated: Boolean(req.user),
      user: req.user,
      organizations: req.user ? getUserOrganizations(db, req.user) : [],
      googleAuthEnabled,
      devAuthEnabled: config.devAuthEnabled,
    });
  });

  router.get("/auth/google", authLimiter, (req, res) => {
    if (!googleAuthEnabled) {
      return res.status(503).send("Google OAuth is not configured on this server.");
    }
    const state = crypto.randomBytes(16).toString("hex");
    const returnTo = sanitizeReturnTo(req.query.returnTo);
    res.cookie(STATE_COOKIE, JSON.stringify({ state, returnTo }), {
      httpOnly: true,
      sameSite: "lax",
      secure: config.isProd,
      maxAge: 10 * 60 * 1000,
      path: "/auth/google/callback",
    });

    const client = makeOAuthClient();
    const url = client.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      prompt: "select_account",
    });
    return res.redirect(url);
  });

  router.get("/auth/google/callback", authLimiter, async (req, res) => {
    if (!googleAuthEnabled) {
      return res.status(503).send("Google OAuth is not configured on this server.");
    }

    const { code, state, error } = req.query;
    const rawCookie = req.cookies && req.cookies[STATE_COOKIE];
    res.clearCookie(STATE_COOKIE, { path: "/auth/google/callback" });

    if (error) {
      return res.redirect("/?authError=cancelled");
    }

    let parsedState = null;
    try {
      parsedState = JSON.parse(rawCookie || "");
    } catch (_) {
      parsedState = null;
    }

    if (!code || !state || !parsedState || parsedState.state !== state) {
      return res.redirect("/?authError=state");
    }

    try {
      const client = makeOAuthClient();
      const { tokens } = await client.getToken(String(code));
      if (!tokens || !tokens.id_token) {
        return res.redirect("/?authError=token");
      }
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: config.googleClientId,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.sub || !payload.email) {
        return res.redirect("/?authError=profile");
      }

      upsertUserAndCreateSession(req, res, payload);
      return res.redirect(sanitizeReturnTo(parsedState.returnTo));
    } catch (err) {
      console.error("[auth] Google callback failed:", err.message);
      return res.redirect("/?authError=failed");
    }
  });

  router.post("/auth/logout", (req, res) => {
    if (req.sessionId) {
      db.prepare(`DELETE FROM sessions WHERE sid = ?`).run(req.sessionId);
    }
    if (req.user) {
      recordEvent(db, {
        eventType: "logout",
        userId: req.user.id,
        visitorId: getOrCreateVisitorId(req, res, config.isProd),
        deviceType: detectDeviceType(req.headers["user-agent"]),
      });
    }
    res.clearCookie(SESSION_COOKIE, { path: "/" });
    return res.json({ ok: true });
  });

  // Optional local-only dev login (strictly disabled in production)
  if (config.devAuthEnabled) {
    router.post("/auth/dev-login", (req, res) => {
      const email = String((req.body && req.body.email) || "dev@localhost").trim().toLowerCase();
      const name = String((req.body && req.body.name) || "Dev User").trim();
      const sub = `dev:${crypto.createHash("sha256").update(email).digest("hex").slice(0, 16)}`;
      const user = upsertUserAndCreateSession(req, res, { sub, email, name, picture: "" });
      return res.json({ ok: true, user });
    });
  }

  return {
    router,
    attachSession,
    requireAuth,
    requireAdmin,
    pruneExpiredSessions,
  };
}

module.exports = { createAuthModule };
