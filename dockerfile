FROM node:20-alpine

# Create app dir
WORKDIR /app

# Install tini for proper signal handling and curl for healthchecks
RUN apk add --no-cache tini curl

# Copy manifests first for better layer caching
COPY package*.json ./

# Install dependencies (include dev deps so ts-node works)
RUN npm ci

# Copy the rest of the source
COPY . .

# Default env
ENV NODE_ENV=production \
    PORT=8787

# Expose API port
EXPOSE 8787

# Simple healthcheck hitting /healthz
HEALTHCHECK --interval=30s --timeout=5s --retries=5 CMD curl -fsS http://localhost:${PORT}/healthz || exit 1

# Use tini as entrypoint
ENTRYPOINT ["/sbin/tini","--"]

# Run TypeScript directly; if you later compile to JS, you can change this to `node dist/server.js`
CMD ["npx","ts-node","server.ts"]