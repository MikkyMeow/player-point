# Architecture

- Next.js App Router and TypeScript provide UI and HTTP handlers.
- PostgreSQL stores projects, their single tracks, sections, and share tokens.
- Prisma owns the schema and migrations.
- MinIO provides local S3-compatible object storage. Production can use R2/S3.
- Audio uploads go directly from the browser to a presigned object-storage URL.
- A signed, HTTP-only cookie protects administrator routes and APIs.
- Public pages are fetched only by a long random share token.
- Playback state is stored per share token and track in `localStorage`.

