## Feature: Portfolio UX and Visual Identity Theme System

### Problem Statement
**Who:** Portfolio owners editing content in `/admin` and end users viewing `/`.
**What:** The current site is functional but visually generic, with limited hierarchy, weak identity differentiation, and an authoring flow that requires raw JSON edits for structural changes.
**Why it matters:** Portfolio sites need trust and memorability; visual sameness and editing friction reduce perceived quality and make it harder for creators to present work confidently.
**Evidence:** Current implementation has a single hardcoded style block in `src/render.tsx`, no theme model in `src/types.ts`, and admin UX centered on a large raw `sections` JSON textarea.

### Discovery Summary
- Public rendering is centralized in `src/render.tsx` (`Layout`, `PortfolioPage`, `Section`), making it the natural insertion point for a server-side theme system.
- Schema and persistence flow (`src/types.ts`, `src/kv.ts`, `src/routes.ts`) already support draft/publish content life cycle, so adding theme metadata is straightforward and reversible.
- Admin routes are simple server-rendered POST flows (`/admin/save`, `/admin/publish`) with no client JS; improvements must remain progressive and form-first.
- Cache behavior currently keys only by path in `src/routes.ts`; theme preview via query string would require cache key updates to avoid variant leakage.

### Constraints Inventory
- Flat `src/` architecture should remain; avoid introducing folder sprawl.
- No client-side JS dependency for critical author workflows.
- Existing draft/publish flow and KV keys should remain intact.
- Need accessible defaults across all themes (contrast, focus visibility, semantic structure).
- Must keep a safe fallback for legacy payloads that do not have theme fields.

### Solution Space
**Option A (Simplest):** Add one global theme selector (`portfolio.theme`) and swap CSS variable token sets only.
- Pros: Fast, low risk, minimal schema/API changes.
- Cons: Limited expressive control per section; admin still mostly JSON-heavy.

**Option B (Balanced, Recommended):** Add curated default themes + modest content model upgrades + typed admin controls while preserving advanced JSON mode.
- Pros: Distinctive visual identity, easy customization, strong backward compatibility, manageable effort.
- Cons: More moving parts than token-only approach.

**Option C (Full):** Full section-level style variants, per-theme templates, advanced editorial layout controls.
- Pros: Maximum expressiveness and uniqueness.
- Cons: Higher complexity, larger validation and maintenance burden.

### Trade-off Analysis
| Chose | Over | Because |
|-------|------|---------|
| Curated 4-theme system with global theme field | Unlimited theme generator | Predictable quality and accessibility can be enforced server-side |
| Typed admin controls + advanced JSON fallback | JSON-only authoring | Reduces user error while preserving flexibility for power users |
| Semantic CSS token layers per theme | Ad hoc per-component overrides | Keeps visual system coherent and maintainable across routes |
| Incremental model expansion | Full schema redesign | Meets customization goals without destabilizing draft/publish flow |

### Proposed Solution
Implement a server-rendered theme system with four default visual identities and a modest UX redesign across both public and admin surfaces. Introduce a `theme` enum at portfolio level and optional presentational fields that improve hierarchy while keeping existing section data valid. Render logic remains in `src/render.tsx`, but moves from one static style string to tokenized theme definitions (palette, typography stacks, radius, spacing, borders, CTA styles, section chrome).

Add default themes:
1. **Bauhaus**: geometric blocks, primary color fields, asymmetric card accents, strong shape contrast.
2. **Swiss Editorial**: strict grid rhythm, typographic hierarchy, restrained palette, high whitespace discipline.
3. **Brutalist Web**: stark contrast, heavy borders, minimal ornament, assertive type scale.
4. **Warm Craft**: earthy palette, softer radii, subtle texture gradients, human editorial tone.

Admin UX shifts to a structured server-rendered form for top-level fields plus typed section editors (hero/projects/contact) and a clearly labeled advanced JSON mode. Preserve no-JS behavior and PRG flow for save/publish actions. Add accessible flash/error patterns and preserve submitted values on validation failures.

### Scope & Deliverables
| Deliverable | Effort | Depends On |
|-------------|--------|------------|
| [D1] Theme architecture + data model updates (`theme` enum, defaults, compatibility) | M | - |
| [D2] Public render system refactor to tokenized themes + four theme implementations | L | D1 |
| [D3] Admin IA and form redesign for theme selection + typed section editing + advanced mode | L | D1 |
| [D4] Validation/error UX improvements (field/path-level issues, value retention, flash semantics) | M | D3 |
| [D5] Accessibility + responsive pass across all themes and admin screens | M | D2, D4 |

### Non-Goals (Explicit Exclusions)
- Client-side live preview framework or SPA behavior.
- User-defined custom CSS or arbitrary theme upload.
- Image upload/media asset management.
- Multi-user roles, audit log, or granular permissions.

### Data Model
Proposed schema extensions (backward compatible defaults):

```ts
type ThemeId = 'bauhaus' | 'swiss' | 'brutalist' | 'warm-craft'

type Portfolio = {
  title: string
  description: string
  theme?: ThemeId // default: 'swiss' (or chosen baseline)
  sections: PortfolioSection[]
}

type HeroSection = {
  type: 'hero'
  heading: string
  subheading: string
  ctaLabel?: string
  ctaHref?: string
  // optional presentational support kept minimal:
  eyebrow?: string
}

type ProjectsSection = {
  type: 'projects'
  heading: string
  items: Array<{
    name: string
    summary: string
    url?: string
    tag?: string
  }>
}

type ContactSection = {
  type: 'contact'
  heading: string
  email: string
  note?: string
}
```

Migration behavior:
- Missing `theme` on stored draft/published payloads maps to default theme during parse/render.
- Existing section shapes remain valid; new optional fields do not break old content.

### API/Interface Contract
- `GET /` returns rendered HTML for published portfolio using selected/default theme.
- `GET /api/portfolio` returns published JSON including `theme` when set.
- `GET /admin` returns admin HTML with theme selector and structured editors populated from draft.
- `POST /admin/save` accepts form fields:
  - `title`, `description`, `theme`
  - structured fields for section editors
  - optional `sections` advanced JSON mode override
  - returns `400` with field/path error details and preserved submitted values when invalid.
- `POST /admin/publish` behavior unchanged: copies valid draft to published and purges caches.

### Implementation Notes (Ordered)
1. **Theme foundation (risk-first):**
   - Add theme enum to schema with defaulting logic.
   - Define token bundles in `render.tsx` (or adjacent constants in flat `src/`).
2. **Public rendering slices:**
   - Swap single `baseStyles` for tokenized CSS templates.
   - Ensure section components map to semantic class hooks that themes style differently.
3. **Admin structured authoring:**
   - Replace monolithic section textarea as primary UI with typed section forms.
   - Keep advanced JSON area under explicit "Advanced" section.
4. **Validation and feedback:**
   - Return path-aware errors (`sections[1].items[0].url` style).
   - Preserve invalid submitted payload in form re-render.
5. **Accessibility + responsive hardening:**
   - Enforce contrast checks and focus-visible styles across themes.
   - Add additional breakpoints and spacing clamps for small/large viewports.

### Acceptance Criteria
- [ ] Public site supports four selectable default themes (Bauhaus, Swiss, Brutalist, Warm Craft) via persisted portfolio field.
- [ ] Theme difference is visibly substantial in palette, typography, spacing rhythm, and section treatment, not just accent color swaps.
- [ ] Existing published/draft payloads without theme still render correctly using default fallback.
- [ ] Admin supports theme selection without requiring JSON edits.
- [ ] Admin structured editing path exists for each section type; advanced JSON mode remains available.
- [ ] Validation errors are field/path specific and submitted values are preserved on error.
- [ ] `/admin` remains protected by basic auth; publish still purges `c.env.caches.default` keys for `/` and `/api/portfolio`.
- [ ] All themes and admin forms meet basic accessibility expectations (keyboard navigation, visible focus, acceptable contrast, semantic headings/labels).

### Test Strategy
| Layer | What | How |
|-------|------|-----|
| Schema/Unit | Theme enum defaulting + backward compatibility | Type-level checks + parser tests for old/new payloads |
| Route/Integration | Save/publish flow including theme persistence and cache purge | Worker integration tests hitting `/admin/save`, `/admin/publish`, `/api/portfolio` |
| Rendering | Theme token application and section output variants | Snapshot/string assertions for each theme |
| Accessibility | Contrast, focus-visible, semantic labels/headings | Manual keyboard pass + automated checker in CI (if available) |
| Responsive | Layout behavior at mobile/tablet/desktop breakpoints | Manual viewport checks in Wrangler local dev |

### Risks & Mitigations
| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Theme variants diverge into unmaintainable CSS | Medium | High | Use semantic token layers and shared component hooks, cap theme count to curated set |
| Validation complexity increases author frustration | Medium | High | Structured forms first, advanced JSON optional, path-specific errors with value retention |
| Accessibility regressions in bold themes | Medium | High | Theme-level contrast gates, common focus styles, accessibility acceptance checklist |
| Cache inconsistencies during theme rollout | Low | Medium | Keep published endpoint cache key stable, purge on publish as today, avoid query-based live theme variants initially |

### Success Metrics
- Distinctiveness: each theme can be identified in <3 seconds by design reviewer without seeing theme name.
- Author efficiency: median save attempts per successful update decreases versus JSON-only baseline.
- Reliability: publish success rate remains >= current baseline after schema expansion.
- Accessibility: zero critical contrast/focus issues in manual QA for all four themes.

### Open Questions
- [ ] Should default fallback theme be `swiss` (safe baseline) or `bauhaus` (stronger brand personality)? → Owner: product/design decision
- [ ] Do we expose theme choice in public API as required output or optional field omitted when default? → Owner: API consistency decision

---

## Implementation Recommendation
Choose **Option B (Balanced)** and ship in vertical slices:
1) Theme model + one polished baseline theme,
2) Add remaining three themes,
3) Structured admin editing,
4) Validation/accessibility hardening.

This keeps rollout reversible (two-way door), delivers immediate visual lift early, and avoids a risky all-at-once schema/UX rewrite.
