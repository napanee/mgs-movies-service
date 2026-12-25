# Authentication

The admin signs in with a YubiKey (WebAuthn, PIN required). There are no passwords.

- GraphQL queries are public, mutations need a session (`extensions.code = "UNAUTHENTICATED"` otherwise).
- The session is a signed JWT in the httpOnly cookie `mgs_session`, valid for 14 days and renewed by `/auth/me`.

## Register a key

```bash
pnpm run migrate
pnpm run setup-admin -- you@example.com
# production: docker compose exec app node dist/src/scripts/setup-admin.js you@example.com
```

The script creates the account if it does not exist and prints a link (`<CLIENT_ORIGIN>/admin/setup#token=...`),
valid for 15 minutes. Open it in the client and touch the key. To replace a lost key, run the script again.

## Configuration

| Variable | Meaning | Default outside production |
| --- | --- | --- |
| `JWT_SECRET` | Signs sessions and setup links, at least 32 characters. Required in production. | insecure dev value |
| `CLIENT_ORIGIN` | Origin of the client, used for CORS and WebAuthn. | `http://localhost:5173` |
| `RP_ID` | Domain the keys are bound to, no scheme or port. Must not change once a key is registered. | `localhost` |

Client and API must share the registrable domain, and `RP_ID` must be that domain or a parent of
`CLIENT_ORIGIN`. The client sends requests with `credentials: 'include'`.

## Endpoints

Bodies are JSON, errors are `{"error": "..."}`. `response` is the object returned by
[`@simplewebauthn/browser`](https://simplewebauthn.dev/docs/packages/browser).

| Endpoint | Body | Result |
| --- | --- | --- |
| `POST /auth/login/options` | | `{handle, options}` |
| `POST /auth/login/verify` | `{handle, response}` | `{user}` and cookie, or `401` |
| `POST /auth/setup/options` | `{token}` | registration options |
| `POST /auth/setup/verify` | `{token, response}` | `201 {user}` and cookie |
| `GET /auth/me` | | `{user}` or `401` |
| `POST /auth/logout` | | `204` |

```ts
const {handle, options} = await post('/auth/login/options');
await post('/auth/login/verify', {handle, response: await startAuthentication({optionsJSON: options})});

const options = await post('/auth/setup/options', {token});
await post('/auth/setup/verify', {token, response: await startRegistration({optionsJSON: options})});
```

Challenges are kept in memory, which works for a single app instance.
