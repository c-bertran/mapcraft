# Built from the repo root: the pnpm lockfile and workspace live there.
FROM node:26-alpine AS build
WORKDIR /repo
RUN npm install -g pnpm@12.0.0
# The lockfile covers the whole workspace, so pnpm needs every package.json.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY app/package.json app/
COPY site/package.json site/
RUN pnpm install --frozen-lockfile --filter @mapcraft/site
COPY site/ site/
RUN pnpm --filter @mapcraft/site build

FROM nginx:1.31-alpine
COPY site/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/site/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
