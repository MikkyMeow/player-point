#!/bin/sh
set -eu
git pull --ff-only
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml run --rm app npx prisma migrate deploy
docker compose -f docker-compose.prod.yml up -d
curl --fail --retry 10 https://rehearse.example.com/api/health

