
# Resume.Builder — MVP Plan

A smart resume SaaS that produces ATS-optimized resumes with a live 100-point score. Built on TanStack Start + Lovable Cloud (Supabase) + Lovable AI Gateway.

## Stack adaptations from your spec

Your spec assumes Next.js + OpenAI + Puppeteer + Stripe. This project runs on **TanStack Start on Cloudflare Workers**, so:

- **Framework**: TanStack Start (file routes in `src/routes/`) instead of Next.js App Router. All concepts map cleanly.
- **AI**: Lovable AI Gateway (Gemini 2.5 Flash by default; upgradable to GPT-5). No API key needed — built in.
- **Auth + DB**: Lovable Cloud (Supabase under the hood) — email/password + Google OAuth.
- **PDF export**: Browser-side print-to-PDF via a dedicated print route + `window.print()`. Puppeteer can't run on Workers, and this gives pixel-perfect A4 output without external services.
- **Stripe**: Deferred. We'll ship the full free experience first; payments can be added in a follow-up.

## Scope for v1

Based on your "1 template + upload parser" answer:

- Landing page with hero, features, social proof, CTA
- Email/password auth (Google OAuth easy to add later)
- Dashboard with resume cards (create, edit, duplicate, delete, download)
- 5-step builder: Personal Info → Experience → Education → Skills → Summary
- Live resume preview pane (desktop) / toggle (mobile) — single "Modern" template
- AI enhancement buttons:
  - Rewrite a single experience bullet
  - Generate the full professional summary
  - Suggest skills based on job title
- 100-point ATS score with breakdown + suggestions, recalculated as data changes
- PDF/DOCX upload parser → auto-fill the builder form
- PDF export via print-to-PDF (clean, no watermark)

Deferred to follow-ups: 3 templates, Stripe paywall, cover letters, LinkedIn optimizer, version history, sharing.

## User flow

```text
Landing  →  Sign up  →  Dashboard
                            │
                  ┌─────────┴─────────┐
                  ▼                   ▼
           Upload existing       Start blank
           PDF/DOCX                    │
                  │                   │
                  └────► Builder (5 steps)
                              │
                  Live preview + Score card
                              │
                              ▼
                       Export PDF
```

## Pages

- `/` — Landing
- `/login`, `/signup` — Auth
- `/dashboard` — Resume list + "New" + "Upload"
- `/builder/$resumeId` — Stepper + live preview + score
- `/upload` — Drag-drop PDF/DOCX, parsing progress, then redirect to builder
- `/print/$resumeId` — Print-only route used for PDF export (hidden from nav)

## Score model (100 pts)

1. ATS Compatibility (25) — contact fields present, summary length, has experience
2. Content Quality (25) — bullets containing metrics (numbers, %, $)
3. Formatting (20) — AI-judged
4. Keyword Density (20) — AI-judged against the target job title
5. Completeness (10) — ≥2 experiences, ≥1 education, ≥5 technical skills

Deterministic dimensions computed locally on every keystroke. AI-judged dimensions (formatting + keywords) refresh on demand or after major edits to keep latency low.

## Data model

`profiles` (id, full_name, email, created_at) — auto-created on signup via trigger.
`resumes` (id, user_id, title, status, score, data jsonb, template_id, created_at, updated_at) — RLS: owner only.

A `user_roles` table is not needed for v1 (no admin features).

## AI integration

All AI calls go through server functions calling the Lovable AI Gateway. Three endpoints:

- `enhanceBullet(role, bullet)` → rewritten bullet with action verb + metric prompt
- `generateSummary(resumeData, targetJobTitle)` → 3-4 sentence summary
- `scoreResume(resumeData, targetJobTitle)` → JSON with formatting + keyword scores, suggestions, missing keywords (uses tool calling for structured output)
- `parseResume(rawText)` → structured `ResumeData` from uploaded file text

## Upload parser

PDF/DOCX upload → extract raw text on the server (pdf-parse + mammoth, both Worker-compatible) → send to AI with a strict JSON tool-call schema → return `ResumeData` → create draft resume → redirect to builder.

## PDF export

Click "Download PDF" → opens `/print/$resumeId` in a new tab → page auto-calls `window.print()` with `@page { size: A4; margin: 0 }` print CSS. Users get the native browser print dialog and a clean A4 PDF.

## Design

- Display font: Bricolage Grotesque; body: DM Sans; mono: JetBrains Mono
- Neutral light theme with indigo accent (`#6366F1`), score colors red/amber/green
- All semantic colors defined as HSL tokens in `src/styles.css`
- Score ring uses an SVG circle with stroke-dashoffset animation
- Builder uses a 50/50 split on desktop, full-screen step + "Preview" toggle on mobile

## Build order

1. Database schema + RLS + auth pages
2. Landing page
3. Dashboard with empty state and CRUD
4. Builder shell (stepper, forms, validation with zod + react-hook-form)
5. Live preview component (Modern template)
6. Local score calculator + ScoreCard UI
7. AI server functions (enhance bullet, summary, AI score)
8. Upload parser route + server function
9. Print route + PDF export button
10. Polish, mobile responsiveness, loading/error states

## Out of scope for this plan (note for later)

- Stripe + Pro plan gating
- Two additional templates
- Cover letter generator, LinkedIn optimizer, JD matcher, version history, public share links

After approval I'll start with the database + auth, then move through the build order above.
