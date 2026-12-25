FROM node:26-slim

ENV PATH=/ci/node_modules/.bin:$PATH \
	NODE_PATH=/ci/node_modules

RUN set -ex \
	&& apt-get update \
	&& apt-get install -y --no-install-recommends \
		make \
		locales \
		gosu \
	&& rm -rf /var/lib/apt/lists/* \
	&& echo "en_US.UTF-8 UTF-8" >> /etc/locale.gen \
	&& locale-gen \
	&& update-locale LANG=en_US.UTF-8

RUN npm install -g pnpm@12.29.0

WORKDIR /ci

RUN mkdir -p /ci/client/
RUN mkdir -p /ci/server/

COPY deployment/cirunner/entrypoint.sh package.json pnpm-lock.yaml pnpm-workspace.yaml /ci/
COPY client/package.json /ci/client
COPY server/package.json /ci/server

RUN set -ex \
	&& pnpm install --frozen-lockfile \
	&& rm -fr /root/.local/share/pnpm/ \
	&& rm -fr /root/.node-gyp/

WORKDIR /app

ENTRYPOINT ["/ci/entrypoint.sh"]
CMD ["bash"]
