# PlayerPoint development rules

- Build only the MVP described in `docs/product.md`.
- Keep one project equal to one audio track.
- Keep the public page read-only and token-based.
- Keep administrator credentials and all secrets in environment variables.
- Use server-side authorization for every modifying operation.
- Update documentation when behavior or architecture changes.
- Before finishing, run lint, typecheck, tests, and a production build.
- Do not publish or connect to a real VPS without explicit approval.

