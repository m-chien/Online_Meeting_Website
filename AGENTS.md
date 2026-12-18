# Repository Agent Guidance

## Project structure

- `FE/` contains the Next.js App Router frontend. Read and follow `FE/AGENTS.md` before changing frontend code, including its instruction to consult the installed Next.js documentation before coding.
- `BE/` contains the Spring Boot backend. Read and follow `BE/AGENTS.md` before changing backend code.
- Preserve the existing frontend/backend architecture and domain organization. Keep changes scoped to the requested feature.

## Admin area

- Admin routes live under `FE/src/app/(admin)/admin/`; shared Admin UI components live in `FE/src/components/admin/`.
- Follow `docs/DESIGN_SYSTEM.md` for every Admin page and component.
- Use the Admin palette tokens mapped in `FE/src/app/globals.css` for the base interface. Semantic pastel accents documented in `docs/DESIGN_SYSTEM.md` may be used for destructive actions; do not use raw color values in Admin component classes.
- Write component and layout styling with Tailwind utility classes directly in `className`. Use global CSS only for design tokens and necessary global rules.
- Reuse components from `@/components/admin` before creating equivalents. Do not introduce a separate component stylesheet when Tailwind utilities can express the style.
- Call Admin endpoints through the strict `adminApi` client methods. Never use demo-token fallback for Admin APIs.
- Enforce authorization in the backend. Frontend route guards and hidden navigation are not security controls.
- Keep Admin pages responsive and include loading, error, empty, focus, disabled, hover, and active states where applicable.

## General implementation rules

- Do not expose credentials, password hashes, tokens, or storage paths in API responses or logs.
- Keep user-facing behavior and existing meeting flows intact unless the task requires a change.
- Do not add dependencies or reorganize unrelated code without a concrete need.
- Do not run tests or other verification commands unless the user asks for verification.
