# El context és l'arrel del repositori (cal el package-lock.json comú).
FROM node:24-alpine AS base
WORKDIR /repo
ENV HOST=0.0.0.0 PORT=4000
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
HEALTHCHECK --interval=5s --timeout=3s --start-period=3s --retries=10 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
EXPOSE 4000

# Desenvolupament: src/ i fixtures/ es munten com a volum i es recarreguen sols.
FROM base AS dev
ENV NODE_ENV=development
RUN npm ci -w @muttulab/api --ignore-scripts
COPY apps/api apps/api
WORKDIR /repo/apps/api
USER node
CMD ["node", "--watch-path=src", "--watch-path=fixtures", "src/server.ts"]

FROM base AS prod
ENV NODE_ENV=production
RUN npm ci -w @muttulab/api --omit=dev --ignore-scripts && npm cache clean --force
COPY apps/api/src apps/api/src
COPY apps/api/fixtures apps/api/fixtures
WORKDIR /repo/apps/api
USER node
CMD ["node", "src/server.ts"]
