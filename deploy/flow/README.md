# Assistant requests

The CV server stores each contact request in `cv.requests` before sending email
and updating the private Flow board. A visitor can add details to the same
request. A SHA-256 fingerprint of the chat session identifies the card.
The browser never receives that fingerprint, the session ID or Flow credentials.

## Deployment

In the CV Compose directory, set `FLOW_POSTGRES_PASSWORD` in `.env` to a new
hex value from `openssl rand -hex 32`. Keep this password with the Flow database
backup. The stack needs Docker Engine with image mounts and Compose with
`include` support. The production configuration was tested on Engine 29 and
Compose 5.

```sh
docker compose up -d --wait flow
docker compose exec flow /flow migrate status
```

Deploy the app with the matching Compose file. Flow has its own PostgreSQL
volume. Only the app needs to reach `http://flow:8080/graphql`. The
`flow-session` service applies `requests.yaml` and uses the Flow CLI to issue
a board-scoped session every 12 hours. The app reads this file from a
read-only volume. Clarity continues to authenticate admins. Flow attributes
moves to the shared `cv-assistant` identity.

The first sync includes earlier requests. Only rows whose `flow_updates`
is null or lower than `updates` need delivery. A background task retries
every 30 seconds. Replays preserve the workflow stage and do not resend
email. If Flow is offline, the inbox remains readable and moves are disabled.

## Local integration test

Run from the repository root with an isolated Flow database. The test writes
synthetic cards. It never needs access to production.

```sh
export FLOW_POSTGRES_PASSWORD=$(openssl rand -hex 32)
tmp=$(mktemp -d)
printf 'services:\n  flow:\n    ports: ["127.0.0.1:58831:8080"]\n' > "$tmp/local.yaml"
flow_test_compose() { docker compose -p cv-flow-test -f deploy/flow/compose.yaml -f "$tmp/local.yaml" "$@"; }
flow_test_compose up -d --wait
flow_test_compose cp flow-session:/run/flow/session.json "$tmp/session.json"
TEST_FLOW_SESSION="$tmp/session.json" pnpm test test/requestFlow.test.ts
flow_test_compose down -v
rm "$tmp/session.json" "$tmp/local.yaml"
rmdir "$tmp"
```

To use this stack with Nuxt before cleanup, configure `NUXT_DATABASE_URL`,
`NUXT_FLOW_ENDPOINT=http://127.0.0.1:58831/graphql` and `NUXT_FLOW_SESSION`
with the full path of the copied file. Run `pnpm db:up` and `pnpm dev`.
Copy the file again when the session expires.
