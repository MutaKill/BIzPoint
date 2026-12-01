# Multi-stage Dockerfile for BizPoint School Business Center
# Stage 1: Build Frontend & Backend
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and build Vite app
COPY . .
RUN npm run build

# Stage 2: Production Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production

# Copy built frontend assets & database scripts
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/db ./db

# Expose BizPoint Port
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Start server
CMD ["node", "-e", "\
const express = require('express');\
const path = require('path');\
const app = express();\
const port = process.env.PORT || 3000;\
app.use(express.static(path.join(__dirname, 'dist')));\
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'bizpoint', timestamp: new Date().toISOString() }));\
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));\
app.listen(port, () => console.log('BizPoint running on port ' + port));\
"]
