# syntax=docker/dockerfile:1

# ---------- Estágio 1: dependências de produção ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# npm ci = instalação reprodutível (usa o package-lock.json); --omit=dev ignora jest/supertest
RUN npm ci --omit=dev

# ---------- Estágio 2: imagem final (enxuta) ----------
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=3000 \
    LOG_DIR=/app/logs
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json server.js ./
COPY src ./src

# Pasta de logs com permissão para o usuário não-root
RUN mkdir -p /app/logs && chown -R node:node /app
# hadolint ignore=DL3066
USER node

EXPOSE 3000

# O Docker marca o contêiner como "healthy" ou "unhealthy" usando a rota /api/health
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://localhost:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.js"]
