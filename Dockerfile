FROM node:22-slim

WORKDIR /app

# Install production dependencies first for better layer caching
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Copy backend and public frontend assets
COPY server ./server
COPY index.html config.js drive.js cloud.js sw.js manifest.webmanifest ./
COPY icons ./icons

# Create persistent SQLite data directory owned by non-root node user
RUN mkdir -p /app/data && chown -R node:node /app

USER node

ENV NODE_ENV=production
ENV PORT=3000
ENV SQLITE_PATH=/app/data/podium.db

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/index.js"]
