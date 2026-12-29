#!/usr/bin/env bash
# Run in the production Compose directory with the full Git revision.
set -euo pipefail
revision=${1:?Expected the image Git revision}
image=$(docker compose config --images | grep '^ghcr.io/eldanto/eldanto:')
previous=$(docker compose ps -q app)
data=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/app/.data"}}{{.Name}}{{end}}{{end}}' "$previous")
test -n "$data"
docker compose pull app
candidate=$(docker image inspect "$image" --format '{{.Id}}')
test "$(docker image inspect "$candidate" --format '{{index .Config.Labels "org.opencontainers.image.revision"}}')" = "$revision"

# No published ports, Traefik routes or production secrets on the temporary worker.
worker=$(docker run -d --rm --cpus=1 --memory=640m --label traefik.enable=false \
    -e NITRO_CLUSTER_WORKERS=1 --mount "type=volume,src=$data,dst=/app/.data" "$candidate")
cleanup() { docker stop -t 2 "$worker" >/dev/null || true; }
trap cleanup EXIT
docker exec -i "$worker" node --input-type=module <<'JS'
import { setTimeout as delay } from 'node:timers/promises'
const base = 'http://127.0.0.1:3000'
const request = async path => fetch(base + path, { signal: AbortSignal.timeout(10000) })
const deadline = Date.now() + 90000
while (!(await request('/api/health').catch(() => undefined))?.ok) {
    if (Date.now() > deadline) throw new Error('Preview did not start')
    await delay(500)
}
const projects = await (await request('/api/sitemap')).json()
const locales = ['/ru', '/en']
const legal = locales.flatMap(locale => ['privacy', 'processing'].map(id => `${locale}/legal/${id}`))
const paths = [...locales, ...legal, ...projects.map(item => item.loc)]
if (!projects.length) console.warn('No projects in the CMS yet')
for (const path of paths) {
    if (!/^\/(ru|en)(\/projects\/[a-z0-9_-]+|\/legal\/(privacy|processing))?$/.test(path)) throw new Error('Unexpected sitemap path')
    if (Date.now() > deadline) throw new Error('Warmup timed out')
    const response = await request(path)
    const html = await response.text()
    if (!response.ok || !html.includes('id="__NUXT_DATA__"') || !html.includes('<h1')) throw new Error(path)
    const check = await request(path)
    await check.body?.cancel()
    if (!check.headers.get('server-timing')?.includes('desc="hit"')) throw new Error('Cache miss on ' + path)
}
console.log('Warm pages', paths.length)
JS
cleanup
trap - EXIT
test "$(docker image inspect "$image" --format '{{.Id}}')" = "$candidate"
docker compose up -d --no-deps --pull never --wait --wait-timeout 90 app
test "$(docker inspect -f '{{.Image}}' "$(docker compose ps -q app)")" = "$candidate"
docker compose ps --format '{{.Service}} {{.Status}}'
