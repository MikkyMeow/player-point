#!/bin/sh
set -eu
backup_dir="${BACKUP_DIR:-./backups}"
mkdir -p "$backup_dir"
stamp="$(date +%Y%m%d-%H%M%S)"
docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U "${POSTGRES_USER:-playerpoint}" "${POSTGRES_DB:-playerpoint}" | gzip > "$backup_dir/playerpoint-$stamp.sql.gz"
find "$backup_dir" -name 'playerpoint-*.sql.gz' -mtime +14 -delete

