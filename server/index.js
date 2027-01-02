"use strict";

const config = require("./config");
const { initDb } = require("./db");
const { createApp } = require("./app");

const db = initDb(config.sqlitePath);
const { app, auth } = createApp({ db, config });

// Prune expired sessions on startup and every 6 hours
auth.pruneExpiredSessions();
const pruneTimer = setInterval(auth.pruneExpiredSessions, 6 * 60 * 60 * 1000);
pruneTimer.unref();

const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`[podium] Server listening on http://0.0.0.0:${config.port} (${config.nodeEnv})`);
  console.log(`[podium] SQLite database: ${config.sqlitePath}`);
  console.log(`[podium] Google OAuth: ${config.googleClientId && config.googleClientSecret ? "enabled" : "not configured"}`);
  console.log(`[podium] Admin emails configured: ${config.adminEmails.size}`);
});

function shutdown(signal) {
  console.log(`[podium] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    try {
      db.close();
    } catch (_) {}
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
