# PlayerPoint

Мобильный плеер для музыкальных репетиций: один администратор создаёт проект,
загружает трек, размечает точки и секции и отправляет музыкантам публичную ссылку.

## Быстрый запуск

Требуются Docker и Docker Compose.

```bash
docker compose up --build
```

Откройте <http://localhost:3000> и войдите:

```text
логин: crush
пароль: ebash
```

MinIO console доступна на <http://localhost:9001> с данными из `.env`.
PostgreSQL и файлы сохраняются в Docker volumes после перезапуска.

## Запуск приложения на хосте

Поднимите только инфраструктуру, примените миграции и запустите Next.js:

```bash
docker compose up -d postgres minio
npm install
npx prisma migrate deploy
npm run dev
```

## Проверки

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

E2E-тесты требуют запущенного приложения:

```bash
npx playwright install chromium
npm run test:e2e
```

## Production

Файлы `docker-compose.prod.yml`, `.env.production.example`, `nginx.conf`,
`scripts/deploy.sh` и `scripts/backup.sh` являются заготовкой. До публикации:

1. замените домен в nginx и скрипте;
2. создайте `.env.production` с надёжными секретами;
3. выпустите TLS-сертификат;
4. настройте R2/S3 CORS для `PUT` с домена приложения;
5. сделайте скрипты исполняемыми и запустите deployment.

Публикация на VPS в рамках текущей задачи не выполнялась.
