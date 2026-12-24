# Node.js API ki image. Repo ke root se banao:  docker build -t paani-alert-api .
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY web/package.json web/
COPY mobile/package.json mobile/
COPY packages/shared/package.json packages/shared/
RUN npm ci --workspace api --workspace packages/shared --include-workspace-root --omit=dev && npm cache clean --force
COPY packages/shared packages/shared
COPY api/src api/src
COPY api/tsconfig.json api/
USER node
WORKDIR /app/api
EXPOSE 4000
# npm ke baghair, taake AWS ka "band ho jao" signal seedha server tak pahunche
CMD ["node", "--import", "tsx", "src/server.ts"]
