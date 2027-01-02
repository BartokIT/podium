"use strict";

const path = require("path");
const crypto = require("crypto");
require("dotenv").config();

function parseEmailList(raw) {
  return new Set(
    String(raw || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProd = nodeEnv === "production";
const port = parseInt(process.env.PORT || "3000", 10);
const baseUrl = (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, "");

// Ephemeral fallback secret for dev; in production SESSION_SECRET should be set in .env
const sessionSecret =
  process.env.SESSION_SECRET ||
  crypto.createHash("sha256").update(`podium-dev-${process.cwd()}`).digest("hex");

const sqlitePath = path.resolve(
  process.cwd(),
  process.env.SQLITE_PATH || "data/podium.db"
);

module.exports = {
  nodeEnv,
  isProd,
  port,
  baseUrl,
  googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
  adminEmails: parseEmailList(process.env.ADMIN_EMAILS),
  sessionSecret,
  sessionTtlDays: Math.max(1, parseInt(process.env.SESSION_TTL_DAYS || "30", 10)),
  sqlitePath,
  devAuthEnabled: !isProd && process.env.DEV_AUTH_ENABLED === "true",
};
