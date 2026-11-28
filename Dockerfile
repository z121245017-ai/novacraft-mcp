FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production \
    NOVACRAFT_API_URL=https://novacraft-x402-api-981337528602.us-central1.run.app

COPY --chown=node:node package.json LICENSE README.md ./
COPY --chown=node:node bin ./bin
COPY --chown=node:node src ./src

USER node

ENTRYPOINT ["node", "/app/bin/novacraft-mcp.mjs"]
