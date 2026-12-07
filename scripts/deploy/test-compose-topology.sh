#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.."

export DB_PASSWORD=compose-fixture-database-password
export JWT_SECRET=compose-fixture-session-secret-material
export MINIO_ACCESS_KEY=compose-fixture
export MINIO_SECRET_KEY=compose-fixture-minio-secret
export NEXT_PUBLIC_KAKAO_MAP_API_KEY=compose-fixture-map-build-key
export WEBHOOK_URL=https://discord.com/api/webhooks/compose-fixture/not-live
export SOLVED_AC_CLIENT_ID=
export SOLVED_AC_CLIENT_SECRET=

secret_dir=$(mktemp -d)
project="anabada-test-release-$$"
cleanup() {
  rm -rf -- "$secret_dir"
  docker image rm "$project-anabada-frontend" "$project-anabada-backend" "$project-database-migrator" >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
umask 077
bash scripts/deploy/render-production-env.sh "$secret_dir/.env"
docker compose --env-file "$secret_dir/.env" -f docker-compose.dev.yaml --profile setup config --format json |
  jq -e '
    (.services | keys == ["anabada-mysql", "database-migrator", "minio"]) and
    (.services["database-migrator"].profiles == ["setup"]) and
    (.services["database-migrator"].depends_on["anabada-mysql"].condition == "service_healthy") and
    ([.services["anabada-mysql"].ports[], .services.minio.ports[]] | all(.host_ip == "127.0.0.1")) and
    (.services["anabada-mysql"].volumes | any(.[]; .type == "volume" and .target == "/var/lib/mysql"))'
for mode in stage prod; do
  docker compose --env-file "$secret_dir/.env" -f "docker-compose.$mode.yaml" config --quiet
  docker compose --env-file "$secret_dir/.env" -f "docker-compose.$mode.yaml" config --format json |
    jq -e --arg mode "$mode" '
      . as $root | .services["database-migrator"] as $m |
      ($root.services | (has("jungol-collector") or has("anabada-crawling")) | not) and
      ($m.profiles == null) and
      ($m.build.context | endswith("/migrations")) and
      ($m.build.dockerfile == "Dockerfile") and
      ($m.environment | keys == ["DB_PASSWORD"]) and
      ($m.networks | has(if $mode == "prod" then "default" else "bada-network" end)) and
      ($m.depends_on["anabada-mysql"].condition == "service_healthy") and
      ($m.restart == "no") and ($m.ports == null) and ($m.volumes == null) and
      ($root.services["anabada-frontend"].build.args | has("NEXT_PUBLIC_KAKAO_MAP_API_KEY")) and
      (["anabada-frontend", "anabada-backend"] |
        all(.[]; $root.services[.].depends_on["database-migrator"].condition == "service_completed_successfully")) and
      ($root.secrets == null) and
      ($root.services | all(.[]; .secrets == null and .env_file == null)) and
      ($m.environment.DB_PASSWORD == $root.services["anabada-mysql"].environment.MYSQL_ROOT_PASSWORD) and
      ($m.environment.DB_PASSWORD == $root.services["anabada-backend"].environment.DB_PASSWORD) and
      ($root.services["anabada-backend"].environment.DB_USER == "root") and
      ($root.services["anabada-backend"].environment.JWT_SECRET == $root.services["anabada-frontend"].environment.JWT_SECRET) and
      ($root.services["anabada-backend"].environment.DB_NAME == "boj_bada") and
      ($root.services["minio"].ports == null) and
      ($root.services["minio"].volumes | any(.[]; .target == "/data")) and
      ($root.services["anabada-frontend"].environment.MINIO_ACCESS_KEY == $root.services["minio"].environment.MINIO_ROOT_USER) and
      ($root.services["anabada-backend"].depends_on["database-migrator"].condition == "service_completed_successfully") and
      ($root.services["anabada-mysql"].healthcheck.test | join(" ") | contains("mysqladmin")) and
      ($root.services["anabada-mysql"].volumes | any(.[]; .type == "bind" and (.source | endswith("/database/my.cnf")) and .target == "/etc/mysql/conf.d/my.cnf" and .read_only == true)) and
      (if $mode == "prod" then
        ($root.networks | keys == ["default"]) and
        ($root.networks.default.external != true) and
        ($root.services | all(.[]; .networks | keys == ["default"])) and
        ($root.services | with_entries(select((.value.ports // []) | length > 0)) | keys == ["bada-nginx"]) and
        ($root.services["bada-nginx"].ports | length == 1 and all(.[]; .published == "80" and .target == 80 and .protocol == "tcp")) and
        ($root.services["anabada-backend"].init == true) and
        ($root.services["anabada-backend"].environment.ALLOWED_ORIGIN == "https://bada.anacnu.com") and
        ($root.services["anabada-frontend"].environment.APP_ORIGIN == "https://bada.anacnu.com")
      else
        ($root.networks["bada-network"].external != true) and
        ($root.services | with_entries(select((.value.ports // []) | length > 0)) | keys == ["bada-nginx"]) and
        ($root.services["bada-nginx"].ports | length == 1 and all(.[]; .published == "8081" and .host_ip == "127.0.0.1" and .target == 80)) and
        ($root.services["anabada-frontend"].environment.APP_ORIGIN == "http://localhost:8081") and
        ($root.services["anabada-backend"].environment.NODE_ENV == "production") and
        ($root.services["anabada-backend"].command | index("--api-only") != null)
      end) and
      ($root.services["anabada-frontend"].environment | has("ANABADA_DEV_LOGIN") | not) and
      ($root.services["anabada-mysql"].volumes |
        if $mode == "stage" then
          any(.[]; .type == "volume" and .source == "mysql-data" and .target == "/var/lib/mysql") and
          any(.[]; .target == "/docker-entrypoint-initdb.d/00-empty-boj-source.sql" and .read_only == true)
        else
          all(.[]; (.target | startswith("/docker-entrypoint-initdb.d") | not)) and
          any(.[]; .type == "bind" and (.source | endswith("/database/mysql_data")) and .target == "/var/lib/mysql")
        end
      )'
done
# 실제 배포 이미지와 프런트엔드의 빌드 인자도 확인한다.
docker compose --env-file "$secret_dir/.env" -p "$project" -f docker-compose.stage.yaml build database-migrator anabada-backend anabada-frontend
docker run --rm --entrypoint sh "$project-anabada-frontend" -ec 'grep -Rq compose-fixture-map-build-key /app/.next/static'
