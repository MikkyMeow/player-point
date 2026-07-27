# API

- `POST /api/auth/login`, `POST /api/auth/logout`
- `GET|POST /api/projects`
- `GET|PATCH|DELETE /api/projects/:projectId`
- `POST /api/projects/:projectId/upload-url`
- `POST /api/projects/:projectId/upload-complete`
- `POST /api/projects/:projectId/sections`
- `PATCH|DELETE /api/projects/:projectId/sections/:sectionId`
- `POST|DELETE /api/projects/:projectId/share`
- `GET /api/audio/:trackId` redirects to a short-lived signed download URL
- `GET /api/health`

All endpoints except audio playback and health require the administrator session.

