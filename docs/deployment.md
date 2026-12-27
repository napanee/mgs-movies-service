# Deployment

Push to `dev` runs `.github/workflows/deploy.yml`: lint and tests, then the image is built, pushed to
`ghcr.io/napanee/mgs-movies-service` (tags `dev`, `sha-<commit>`) and deployed by `deploy-env.yml`.
Other branches only run `lint-and-test.yml`.

The deploy copies `deployment/compose.yaml` and `deployment/nginx/` to the server, writes `.env` next to it and runs
`docker compose pull app && docker compose up -d`, then reloads nginx so config changes apply.
The app container runs the database migrations on start.
There are no published ports. Only the nginx container joins the external Docker network `nginx-proxy-network`;
nginx Proxy Manager forwards the domain to `mgs-movies-nginx-dev:80` and terminates TLS.
The nginx container proxies to the app and serves `/media/` directly from the media volume.

## Images

The app stores the TMDB original. Clients request WebP variants as `<name>_w<width>.webp` next to the original,
e.g. `/media/28/1f36c/f071c02ce09f8edffb6452c4862acb79_w780.webp`. If the file does not exist, nginx passes the
request to the app, which creates it with sharp, saves it in the volume and returns it. Allowed widths are
`IMAGE_WIDTHS` in `server/src/utils/image-variant.ts`. Center crops `<name>_<width>x<height>.webp` (portrait
backdrops for phones) are limited to `IMAGE_CROPS`. Other sizes return 404. Images are never enlarged.
All media files are sent with `Cache-Control: public, max-age=31536000, immutable`.

## One-time setup

On the server:

```bash
docker network ls | grep nginx-proxy-network   # must exist
mkdir -p /opt/docker/mgs-movies-dev
```

In GitHub (Settings, Secrets and variables, Actions). Values that differ per stage (`CLIENT_ORIGIN`, `RP_ID`,
`POSTGRES_PASSWORD`, `JWT_SECRET`) belong in the GitHub environment of that stage (Settings, Environments, `dev`),
the rest can stay at repository level:

| Name | Type | Value |
| --- | --- | --- |
| `SERVER_HOST`, `SERVER_USER`, `SSH_PRIVATE_KEY` | secret | SSH access to the server |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | secret | Database. Use letters and digits only (`openssl rand -hex 16` for the password). |
| `JWT_SECRET` | secret | At least 32 characters, letters and digits only (`openssl rand -hex 32`). |
| `MOVIE_DB_KEY` | secret | TMDB bearer token |
| `CLIENT_ORIGIN` | variable | Public URL, e.g. `https://movies.example.com` |
| `RP_ID` | variable | Domain of the URL, e.g. `movies.example.com` |

In nginx Proxy Manager: new proxy host for the domain, forward to `mgs-movies-nginx-dev`, port `80`, with an SSL
certificate and "Force SSL". Websockets are not needed.

## First admin

```bash
cd /opt/docker/mgs-movies-dev
docker compose exec app node dist/src/scripts/setup-admin.js you@example.com
```

Open the printed link and register the YubiKey.

## Adding a production stage

Add a job to `deploy.yml` that calls `deploy-env.yml` with another `target`, `app_version` and `app_env`
(see planning-poker for the release-based variant).
