#!/bin/sh
set -eu

# Direct entry requires Docker Compose, Bun, and installed frontend dependencies.
command -v bun >/dev/null

script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repository_dir=$(CDPATH= cd -- "$script_dir/../.." && pwd)
cd "$repository_dir"

project="anabada_browser_smoke_$$"
compose="docker compose -p $project -f backend/test/docker-compose.browser-smoke.yaml"
cleanup() {
  $compose down -v --remove-orphans >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

rm -rf test-output/frontend-smoke
mkdir -p test-output/frontend-smoke
$compose config >/dev/null
$compose up --build -d --wait --wait-timeout 90 anabada-mysql
mysql() {
  $compose exec -T anabada-mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --default-character-set=utf8mb4 -uroot "$@"' mysql "$@"
}
printf '%s\n' 'CREATE DATABASE anabada CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;' | mysql
mysql anabada < migrations/legacy/001_new_schema.sql
if ! $compose up --build -d --wait --wait-timeout 150 bada-nginx; then
  $compose logs jungol-migrator browser-smoke-seed anabada-backend anabada-frontend minio
  exit 1
fi
mysql_address=$($compose port anabada-mysql 3306)
http_address=$($compose port bada-nginx 80)
# The host fixture runs the real callback and membership binding against this stack.
# Keep settings explicit: no local .env credentials or production auth bypasses.
if ! (
  cd frontend
  SMOKE_BASE_URL="http://$http_address" \
  APP_ORIGIN=http://localhost \
  JWT_SECRET=browser-smoke-only-session-secret-material \
  SOLVED_AC_CLIENT_ID=browser-smoke-client \
  SOLVED_AC_CLIENT_SECRET=browser-smoke-provider-secret \
  DB_HOST=127.0.0.1 DB_PORT="${mysql_address##*:}" DB_USER=root \
  DB_PASSWORD=browser-smoke-only DB_NAME=boj_bada \
  bun test ./src/server/auth/admin-contract.smoke.test.ts --timeout 30000
) > test-output/frontend-smoke/admin-auth-contract.log 2>&1; then
  cat test-output/frontend-smoke/admin-auth-contract.log
  $compose logs anabada-backend anabada-frontend
  exit 1
fi
cat test-output/frontend-smoke/admin-auth-contract.log
# Linux CI의 bind mount는 runner 소유이므로 같은 UID/GID로 테스트 산출물을 기록한다.
$compose run --build --rm --no-deps --user "$(id -u):$(id -g)" browser-smoke
