FROM node:26-slim as base

ENV CONTAINER_USER=container

RUN npm install -g pnpm@12.30.1

RUN set -ex \
	&& groupadd -r $CONTAINER_USER --gid=99 \
	&& useradd -r -M -g $CONTAINER_USER -s /usr/sbin/nologin --uid=99 $CONTAINER_USER \
	&& apt-get update \
	&& apt-get install -y --no-install-recommends \
		media-types \
		locales \
		gosu \
	&& rm -rf /var/lib/apt/lists/* \
	&& echo "en_US.UTF-8 UTF-8" >> /etc/locale.gen \
	&& locale-gen \
	&& update-locale LANG=en_US.UTF-8


FROM base as builder

WORKDIR /build

RUN mkdir -p /build/client/
RUN mkdir -p /build/server/

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml /build/
COPY client/package.json /build/client
COPY server/package.json /build/server

RUN set -ex \
	&& pnpm install --frozen-lockfile \
	&& rm -fr /root/.local/share/pnpm/ \
	&& rm -fr /root/.node-gyp/

COPY . /build/

# The client calls the API on its own origin.
ENV VITE_API_URL=/graphql

RUN pnpm run generate:graphql
RUN pnpm run build


FROM base as app

RUN mkdir -p /app/server/

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml deployment/app/entrypoint.sh /app/
COPY deployment/app/sequelizerc.js /app/.sequelizerc
COPY deployment/app/sequelize-config.js /app/.sequelize-config.js
COPY server/package.json /app/server
COPY --from=builder /build/dist/ /app/dist/

WORKDIR /app

RUN set -ex \
	&& pnpm install --frozen-lockfile --prod --filter ./server \
	&& rm -fr /root/.local/share/pnpm/ \
	&& rm -fr /root/.node-gyp/

# Must exist with the right owner so a new media volume inherits it.
RUN mkdir -p /app/web/media && chown -R $CONTAINER_USER:$CONTAINER_USER /app/web

ARG BUILD
ENV BUILD=$BUILD

# Also applies to `docker compose exec`, which skips the entrypoint.
USER $CONTAINER_USER

ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["sh", "-c", "node_modules/.bin/sequelize db:migrate && exec node dist/src/server.js"]
