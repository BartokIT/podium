"use strict";

const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { createAuthModule } = require("./auth");
const { createOrganizationsRouter } = require("./organizations");
const { createProjectsRouter } = require("./projects");
const { createAnalyticsRouter } = require("./analytics");

const ROOT_DIR = path.resolve(__dirname, "..");

function createApp({ db, config }) {
  const app = express();
  app.set("trust proxy", 1);

  app.use(
    helmet({
      // Podium uses inline scripts/styles and Google GIS/Fonts
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "5mb" }));

  const auth = createAuthModule({ db, config });
  app.use(auth.attachSession);

  // Healthcheck
  app.get("/health", (req, res) => {
    try {
      db.prepare("SELECT 1").get();
      return res.json({ status: "ok", uptime: Math.round(process.uptime()) });
    } catch (err) {
      return res.status(500).json({ status: "error" });
    }
  });

  // Dynamic frontend config.js so Google Drive client ID & backend flag come from env
  app.get("/config.js", (req, res) => {
    res.setHeader("Content-Type", "application/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    const cfg = {
      googleClientId: config.googleClientId || "",
      backendEnabled: true,
    };
    return res.send(`window.STAGEPLAN_CONFIG = ${JSON.stringify(cfg)};\n`);
  });

  // API rate limit (generous for auto-save & interactive use)
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/", apiLimiter);

  // Auth, Organizations, Projects, and Analytics routes
  app.use(auth.router);
  app.use(createOrganizationsRouter({ db, config, requireAuth: auth.requireAuth, requireAdmin: auth.requireAdmin }));
  app.use(createProjectsRouter({ db, config, requireAuth: auth.requireAuth }));
  app.use(createAnalyticsRouter({ db, config, requireAdmin: auth.requireAdmin }));

  // Dedicated /login entrypoint opens the login screen directly
  app.get("/login", (req, res) => {
    return res.redirect("/?login=1");
  });

  // Protected Admin Dashboard page
  app.get("/admin", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return res.sendFile(path.join(__dirname, "views", "admin.html"));
  });

  // Static frontend assets (explicitly serve only public web files, never server/ or data/ or .env)
  const staticFiles = new Set([
    "/index.html",
    "/drive.js",
    "/cloud.js",
    "/sw.js",
    "/manifest.webmanifest",
  ]);

  app.get("/", (req, res) => {
    return res.sendFile(path.join(ROOT_DIR, "index.html"));
  });

  app.get(Array.from(staticFiles), (req, res) => {
    return res.sendFile(path.join(ROOT_DIR, req.path.slice(1)));
  });

  app.use("/icons", express.static(path.join(ROOT_DIR, "icons"), { maxAge: "7d" }));
  app.use("/docs", express.static(path.join(ROOT_DIR, "docs"), { maxAge: "7d" }));

  return { app, auth };
}

module.exports = { createApp };
