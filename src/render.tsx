import type {
  ContactSection,
  HeroSection,
  Portfolio,
  PortfolioSection,
  Project,
  ProjectsSection,
  ThemeId,
} from './types'

type RenderTheme = ThemeId | 'admin'

type LayoutProps = {
  pageTitle: string
  theme: RenderTheme
  children: any
}

type SectionType = PortfolioSection['type']

type FieldPointer =
  | 'title'
  | 'description'
  | 'theme'
  | 'sections-json'
  | 'sections.hero.heading'
  | 'sections.hero.subheading'
  | 'sections.hero.eyebrow'
  | 'sections.hero.ctaLabel'
  | 'sections.hero.ctaHref'
  | 'sections.projects.heading'
  | 'sections.projects.items'
  | 'sections.contact.heading'
  | 'sections.contact.email'
  | 'sections.contact.note'

export type AdminFormError = {
  field: FieldPointer
  message: string
}

export type AdminFormValues = {
  title: string
  description: string
  theme: string
  sectionsJson: string
  sectionsMode: 'structured' | 'json'
  heroEnabled: boolean
  heroEyebrow: string
  heroHeading: string
  heroSubheading: string
  heroCtaLabel: string
  heroCtaHref: string
  projectsEnabled: boolean
  projectsHeading: string
  projectsItemsText: string
  contactEnabled: boolean
  contactHeading: string
  contactEmail: string
  contactNote: string
}

export type AdminReviewData = {
  draft: Portfolio
  published: Portfolio
}

type AdminRenderOptions = {
  message?: string
  isError?: boolean
  formValues?: AdminFormValues
  errors?: AdminFormError[]
  review?: AdminReviewData
}

type AdminPageProps = {
  portfolio: Portfolio
  message?: string
  isError?: boolean
  formValues: AdminFormValues
  errors?: AdminFormError[]
  review?: AdminReviewData
}

const themeCatalog: Array<{ id: ThemeId; name: string; note: string }> = [
  {
    id: 'swiss',
    name: 'Swiss Editorial',
    note: 'Grid-first composition with restrained color and strong hierarchy.',
  },
  {
    id: 'bauhaus',
    name: 'Bauhaus',
    note: 'Primary blocks, geometric framing, and playful asymmetry.',
  },
  {
    id: 'brutalist',
    name: 'Brutalist Web',
    note: 'Hard contrast, heavy borders, and no-nonsense typography.',
  },
  {
    id: 'warm-craft',
    name: 'Warm Craft',
    note: 'Earthy palette, soft surfaces, and editorial warmth.',
  },
]

const getThemeName = (theme: ThemeId): string => {
  return themeCatalog.find((item) => item.id === theme)?.name ?? 'Swiss Editorial'
}

const getSection = <T extends PortfolioSection>(sections: PortfolioSection[], type: T['type']): T | undefined => {
  return sections.find((section) => section.type === type) as T | undefined
}

const serializeProjectsItems = (items: Project[]): string => {
  if (items.length === 0) {
    return ''
  }

  return items
    .map((item) => [item.name, item.summary, item.tag ?? '', item.url ?? ''].join(' | '))
    .join('\n')
}

const projectsHint = 'One project per line: name | summary | tag(optional) | url(optional)'

export const createAdminFormValues = (portfolio: Portfolio): AdminFormValues => {
  const hero = getSection<HeroSection>(portfolio.sections, 'hero')
  const projects = getSection<ProjectsSection>(portfolio.sections, 'projects')
  const contact = getSection<ContactSection>(portfolio.sections, 'contact')

  return {
    title: portfolio.title,
    description: portfolio.description,
    theme: portfolio.theme,
    sectionsJson: JSON.stringify(portfolio.sections, null, 2),
    sectionsMode: 'structured',
    heroEnabled: Boolean(hero),
    heroEyebrow: hero?.eyebrow ?? '',
    heroHeading: hero?.heading ?? '',
    heroSubheading: hero?.subheading ?? '',
    heroCtaLabel: hero?.ctaLabel ?? '',
    heroCtaHref: hero?.ctaHref ?? '',
    projectsEnabled: Boolean(projects),
    projectsHeading: projects?.heading ?? '',
    projectsItemsText: serializeProjectsItems(projects?.items ?? []),
    contactEnabled: Boolean(contact),
    contactHeading: contact?.heading ?? '',
    contactEmail: contact?.email ?? '',
    contactNote: contact?.note ?? '',
  }
}

const toHtml = async (page: any | Promise<any>): Promise<string> => {
  const resolved = await page
  return `<!DOCTYPE html>${String(resolved)}`
}

const baseStyles = `
:root {
  color-scheme: light;
  --font-body: "Avenir Next", "Segoe UI", sans-serif;
  --font-display: "Iowan Old Style", "Palatino Linotype", serif;
  --font-mono: "IBM Plex Mono", "SFMono-Regular", monospace;
  --bg: #f3f5f7;
  --surface: #ffffff;
  --surface-2: #f8fafb;
  --text: #18202a;
  --muted: #5c6979;
  --line: #d4dde8;
  --accent: #1f5c87;
  --accent-strong: #0f3c59;
  --danger: #c41c1c;
  --danger-bg: #fce8e8;
  --focus: #0b84ff;
  --radius-lg: 16px;
  --radius-md: 12px;
  --space-1: 0.4rem;
  --space-2: 0.7rem;
  --space-3: 1rem;
  --space-4: 1.4rem;
  --space-5: 2rem;
  --space-6: 2.8rem;
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
}

body {
  font-family: var(--font-body);
  color: var(--text);
  background:
    radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--accent) 12%, transparent) 0, transparent 36%),
    radial-gradient(circle at 100% 100%, color-mix(in srgb, var(--accent) 8%, transparent) 0, transparent 40%),
    var(--bg);
  line-height: 1.55;
}

a {
  color: inherit;
}

a:focus-visible,
button:focus-visible,
input:focus-visible,
textarea:focus-visible,
select:focus-visible,
summary:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

.site-shell {
  max-width: 980px;
  margin: 0 auto;
  padding: clamp(1.1rem, 3vw, 3rem) 1rem 4rem;
}

.stack {
  display: grid;
  gap: var(--space-3);
}

.row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.top-nav {
  justify-content: flex-end;
  margin-bottom: var(--space-2);
}

.panel {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  padding: clamp(0.95rem, 2vw, 1.5rem);
  box-shadow: 0 1px 3px rgba(14, 28, 45, 0.06), 0 8px 24px rgba(14, 28, 45, 0.08);
  transition: box-shadow 200ms ease, transform 200ms ease;
}

.page-header {
  gap: var(--space-2);
}

h1,
h2,
h3 {
  margin: 0;
  font-family: var(--font-display);
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-weight: 600;
}

h1 {
  font-size: clamp(2.0rem, 5.2vw, 3.5rem);
  letter-spacing: -0.025em;
}

h2 {
  font-size: clamp(1.45rem, 3.2vw, 2.2rem);
  letter-spacing: -0.02em;
}

h3 {
  font-size: clamp(1.1rem, 2.5vw, 1.45rem);
}

p {
  margin: 0;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--line));
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.71rem;
  font-weight: 800;
  color: var(--accent);
  background: linear-gradient(135deg, var(--surface-2) 0%, color-mix(in srgb, var(--surface) 80%, var(--surface-2)) 100%);
}

.lead {
  max-width: 72ch;
  color: var(--muted);
  font-size: clamp(1.04rem, 2.2vw, 1.22rem);
  line-height: 1.6;
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  border: 2px solid var(--accent);
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  text-decoration: none;
  padding: 0.62rem 1.2rem;
  font-weight: 600;
  font-size: 0.95rem;
  letter-spacing: 0.3px;
  transition: all 180ms cubic-bezier(0.34, 1.56, 0.64, 1);
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(31, 92, 135, 0.2);
}

.button:hover {
  background: var(--accent-strong);
  border-color: var(--accent-strong);
  box-shadow: 0 4px 12px rgba(31, 92, 135, 0.3);
  transform: translateY(-2px);
}

.button:active {
  transform: translateY(0);
}

.button.ghost {
  background: transparent;
  color: var(--accent);
  border-color: var(--accent);
  box-shadow: none;
}

.button.ghost:hover {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  box-shadow: none;
}

.button.danger {
  background: #d42c2c;
  border-color: #d42c2c;
  box-shadow: 0 2px 8px rgba(212, 44, 44, 0.2);
}

.button.danger:hover {
  background: #b91e1e;
  border-color: #b91e1e;
  box-shadow: 0 4px 12px rgba(212, 44, 44, 0.3);
}

.hero-panel {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, rgba(31, 92, 135, 0.04) 0%, rgba(31, 92, 135, 0.02) 100%);
}

.hero-panel::after {
  content: "";
  position: absolute;
  width: 240px;
  height: 240px;
  right: -120px;
  top: -120px;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--accent) 12%, transparent) 0%, transparent 70%);
}

.hero-panel > * {
  position: relative;
  z-index: 1;
}

.projects-grid {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: var(--space-3);
}

.project-item {
  border: 1px solid var(--line);
  background: linear-gradient(135deg, var(--surface) 0%, color-mix(in srgb, var(--surface-2) 60%, var(--surface)) 100%);
  border-radius: var(--radius-md);
  padding: var(--space-4);
  min-height: 160px;
  transition: all 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 1px 2px rgba(14, 28, 45, 0.04);
}

.project-item:hover {
  border-color: color-mix(in srgb, var(--accent) 40%, var(--line));
  box-shadow: 0 4px 12px rgba(14, 28, 45, 0.1);
  transform: translateY(-4px);
}

.tag {
  display: inline-flex;
  align-self: flex-start;
  border-radius: 6px;
  padding: 0.28rem 0.68rem;
  font-size: 0.73rem;
  font-weight: 700;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, #fff) 0%, color-mix(in srgb, var(--accent) 8%, #fff) 100%);
  color: var(--accent-strong);
  letter-spacing: 0.4px;
  text-transform: uppercase;
  border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
}

.contact-line {
  font-size: 1.1rem;
  font-weight: 700;
}

.muted-box {
  border: 2px dashed var(--line);
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--surface-2) 0%, color-mix(in srgb, var(--surface) 90%, var(--surface-2)) 100%);
  padding: var(--space-4);
  display: grid;
  gap: var(--space-3);
  color: var(--muted);
}

.flash {
  border-radius: var(--radius-md);
  border: 1px solid color-mix(in srgb, var(--accent) 35%, #fff);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 9%, #fff) 0%, color-mix(in srgb, var(--accent) 6%, #fff) 100%);
  color: var(--text);
  padding: 0.85rem 1rem;
  font-weight: 600;
  font-size: 0.95rem;
}

.flash.error {
  background: linear-gradient(135deg, #fce8e8 0%, #fde8e8 100%);
  border-color: color-mix(in srgb, var(--danger) 30%, #fff);
  color: var(--danger);
}

.subtle {
  color: var(--muted);
}

.field {
  display: grid;
  gap: 0.4rem;
}

.label {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--text);
  letter-spacing: 0.3px;
}

.check {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 700;
  color: var(--text);
}

input,
select,
textarea {
  width: 100%;
  border: 1.5px solid var(--line);
  border-radius: var(--radius-md);
  background: #fff;
  color: var(--text);
  padding: 0.7rem 0.85rem;
  font: 400 0.96rem/1.45 var(--font-body);
  transition: all 180ms ease;
}

input:focus,
select:focus,
textarea:focus {
  outline: none;
  border-color: var(--accent);
  background: #fff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 10%, transparent);
}

input[type="checkbox"] {
  width: 1.05rem;
  height: 1.05rem;
  padding: 0;
}

select {
  appearance: none;
  background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
  background-position: calc(100% - 16px) calc(50% - 3px), calc(100% - 10px) calc(50% - 3px);
  background-size: 6px 6px, 6px 6px;
  background-repeat: no-repeat;
  padding-right: 2rem;
}

textarea {
  min-height: 130px;
  resize: vertical;
}

textarea[name="sections-json"] {
  min-height: 320px;
  font-family: var(--font-mono);
  font-size: 0.92rem;
}

.field-hint {
  color: var(--muted);
  font-size: 0.85rem;
}

.field-error {
  color: var(--danger);
  font-size: 0.86rem;
  font-weight: 600;
}

.error-summary {
  border-color: color-mix(in srgb, var(--danger) 30%, #fff);
  background: color-mix(in srgb, var(--danger) 9%, #fff);
}

.error-summary h2 {
  font-size: 1rem;
  margin-bottom: 0.5rem;
}

.error-summary ul {
  margin: 0;
  padding-left: 1.4rem;
  display: grid;
  gap: 0.4rem;
}

.error-summary li {
  font-size: 0.9rem;
}

.error-summary li a {
  color: var(--danger);
  text-decoration: underline;
  cursor: pointer;
}

.error-summary li a:hover {
  color: var(--accent-strong);
  text-decoration-line: underline;
}

.mode-switch {
  display: inline-flex;
  border: 2px solid var(--line);
  border-radius: 8px;
  padding: 0.3rem;
  background: var(--surface-2);
  gap: 0.3rem;
}

.mode-switch button {
  border: 0;
  border-radius: 6px;
  padding: 0.5rem 0.95rem;
  font-size: 0.86rem;
  font-weight: 700;
  background: transparent;
  color: var(--muted);
  transition: all 150ms ease;
  cursor: pointer;
}

.mode-switch button:hover {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
}

.mode-switch .active {
  background: #fff;
  color: var(--accent);
  border: 1px solid var(--line);
  box-shadow: 0 2px 4px rgba(31, 92, 135, 0.12);
}

.section-frame {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--surface-2) 0%, color-mix(in srgb, var(--surface) 95%, var(--surface-2)) 100%);
  padding: var(--space-3);
  transition: all 200ms ease;
}

.section-frame.section-disabled {
  opacity: 0.6;
  pointer-events: none;
}

.section-frame:has(> .check input:checked) {
  border-color: color-mix(in srgb, var(--accent) 30%, var(--line));
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 3%, var(--surface-2)) 0%, color-mix(in srgb, var(--accent) 1%, var(--surface)) 100%);
}

.editor-header {
  position: sticky;
  top: 0;
  background: var(--surface);
  border-bottom: 1px solid var(--line);
  padding: var(--space-3) 0;
  margin: calc(var(--space-3) * -1) 0 var(--space-3) 0;
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.editor-header h2 {
  margin: 0;
  flex: 1;
}

.editor-mode-hint {
  color: var(--muted);
  font-size: 0.85rem;
  margin-top: 0.35rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.section-info {
  display: flex;
  gap: var(--space-2);
  align-items: center;
  font-size: 0.85rem;
}

.section-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: var(--accent);
  padding: 0.25rem 0.55rem;
  border-radius: 4px;
  font-weight: 600;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.section-error-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--danger);
  font-weight: 700;
  font-size: 0.8rem;
}

.action-bar {
  position: sticky;
  bottom: 0;
  background: var(--surface);
  border-top: 1px solid var(--line);
  padding: var(--space-3) var(--space-4);
  margin: var(--space-4) calc(var(--space-3) * -1) calc(var(--space-3) * -1) calc(var(--space-3) * -1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);
  z-index: 40;
  box-shadow: 0 -2px 8px rgba(14, 28, 45, 0.06);
}

.action-bar-actions {
  display: flex;
  gap: var(--space-3);
  align-items: center;
}

.auto-save-status {
  color: var(--muted);
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.auto-save-status.saved::before {
  content: "✓";
  color: var(--accent);
  font-weight: 700;
}

.global-settings {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  padding: var(--space-3);
  margin-bottom: var(--space-3);
}

.global-settings summary {
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  user-select: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.global-settings summary::marker {
  color: var(--accent);
}

.global-settings[open] {
  background: var(--surface);
}

.global-settings-fields {
  display: grid;
  gap: var(--space-3);
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--line);
}

.review-modal-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0;
  background: transparent;
  border: none;
  color: var(--accent);
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  text-decoration: underline;
}

.review-modal-trigger:hover {
  color: var(--accent-strong);
}

.review-grid {
  display: grid;
  gap: var(--space-3);
}

.review-card {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  background: var(--surface-2);
}

.review-card h3 {
  margin-bottom: 0.4rem;
}

.key-value {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.3rem;
}

.key-value li {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.9rem;
}

.key {
  font-weight: 700;
}

.preview-links {
  display: grid;
  gap: 0.3rem;
  font-size: 0.9rem;
}

.preview-links a {
  width: fit-content;
  color: var(--accent-strong);
}

details {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 0.75rem;
  background: var(--surface-2);
}

summary {
  cursor: pointer;
  font-weight: 700;
}

pre {
  margin: 0.7rem 0 0;
  white-space: pre-wrap;
  word-break: break-word;
  font: 0.82rem/1.45 var(--font-mono);
  color: var(--muted);
}

.theme-swiss {
  --font-body: "Helvetica Neue", "Nimbus Sans", "Arial Nova", sans-serif;
  --font-display: "Helvetica Neue", "Nimbus Sans", "Arial Nova", sans-serif;
  --bg: #f1f3f6;
  --surface: #ffffff;
  --surface-2: #f8f9fb;
  --text: #11192b;
  --muted: #56677a;
  --line: #cbd6e3;
  --accent: #1a5f9c;
  --accent-strong: #0d3d63;
  --radius-lg: 12px;
  --radius-md: 8px;
}

.theme-swiss .page-header {
  border-left: 5px solid var(--accent);
  padding-left: 1rem;
}

.theme-swiss .button {
  border-radius: 6px;
}

.theme-swiss .eyebrow,
.theme-swiss .tag {
  border-radius: 4px;
}

.theme-bauhaus {
  --font-body: "Futura", "Century Gothic", "Trebuchet MS", sans-serif;
  --font-display: "Futura", "Century Gothic", "Trebuchet MS", sans-serif;
  --bg: #fcf4df;
  --surface: #fff8ea;
  --surface-2: #fffdf7;
  --text: #0d0d0d;
  --muted: #434343;
  --line: #1a1a1a;
  --accent: #1a6db5;
  --accent-strong: #0d3f6f;
  --radius-lg: 4px;
  --radius-md: 4px;
}

.theme-bauhaus .panel {
  border-width: 2px;
  box-shadow: 6px 6px 0 rgba(26, 26, 26, 0.15);
  border-color: #000;
}

.theme-bauhaus .button {
  background: #e63946;
  border-color: #000;
  border-width: 2px;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.1);
  border-radius: 2px;
}

.theme-bauhaus .button:hover {
  background: #d62828;
  box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.15);
}

.theme-bauhaus .page-header {
  background: linear-gradient(135deg, #f7e4ad 0%, #1a6db5 60%, #f0f0f0 100%);
  border-left: 6px solid #000;
  color: #000;
}

.theme-bauhaus .hero-panel {
  background: linear-gradient(125deg, #fff8ea 0%, #e63946 65%, #e63946 100%);
}

.theme-brutalist {
  --font-body: "Arial", "Helvetica", sans-serif;
  --font-display: "Arial Black", "Impact", sans-serif;
  --bg: #e0e0e0;
  --surface: #ffffff;
  --surface-2: #ffffff;
  --text: #000000;
  --muted: #333333;
  --line: #000000;
  --accent: #ff1744;
  --accent-strong: #d01040;
  --radius-lg: 0;
  --radius-md: 0;
}

.theme-brutalist .panel {
  border: 3px solid #000;
  box-shadow: none;
  background: #fff;
}

.theme-brutalist .project-item {
  border: 3px solid #000;
  background: #fff;
}

.theme-brutalist .button {
  border-radius: 0;
  border-width: 3px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 900;
  box-shadow: 5px 5px 0 #000;
}

.theme-brutalist .button:hover {
  box-shadow: 8px 8px 0 #000;
  background: #ffeb3b;
  color: #000;
  border-color: #000;
}

.theme-brutalist .page-header,
.theme-brutalist .hero-panel {
  background: #ffeb3b;
  border: 3px solid #000;
}

.theme-brutalist .eyebrow {
  background: #000;
  color: #fff;
  border: none;
  text-transform: uppercase;
  font-weight: 900;
}

.theme-warm-craft {
  --font-body: "Palatino Linotype", "Book Antiqua", "Garamond", serif;
  --font-display: "Optima", "Palatino Linotype", serif;
  --bg: #f5ede4;
  --surface: #faf7f0;
  --surface-2: #fef8f2;
  --text: #3a2817;
  --muted: #6d5445;
  --line: #dcc9b8;
  --accent: #8b5a3c;
  --accent-strong: #5c3a23;
  --radius-lg: 24px;
  --radius-md: 16px;
}

.theme-warm-craft .panel {
  box-shadow: 0 8px 24px rgba(90, 58, 35, 0.12), 0 2px 4px rgba(90, 58, 35, 0.06);
  background: linear-gradient(135deg, #faf7f0 0%, #fef8f2 100%);
}

.theme-warm-craft .project-item {
  background: linear-gradient(135deg, #faf7f0 0%, #fef8f2 100%);
  border-color: #dcc9b8;
}

.theme-warm-craft .button {
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(139, 90, 60, 0.2);
}

.theme-warm-craft .page-header {
  background: linear-gradient(180deg, #fffbf5 0%, #faf1e4 100%);
}

.theme-warm-craft .hero-panel {
  background: linear-gradient(135deg, #fffbf5 0%, #faf1e4 100%);
}

.theme-admin {
  --font-body: "Avenir Next", "Segoe UI", sans-serif;
  --font-display: "Avenir Next", "Segoe UI", sans-serif;
  --bg: #f0f4f9;
  --surface: #ffffff;
  --surface-2: #f6f9fd;
  --text: #15202b;
  --muted: #546d7e;
  --line: #c5d3e0;
  --accent: #0f7e8c;
  --accent-strong: #094e54;
  --radius-lg: 12px;
  --radius-md: 8px;
}

.theme-admin .page-header {
  border-left: 4px solid var(--accent);
  padding-left: 0.8rem;
}

@media (min-width: 760px) {
  .projects-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .review-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .site-shell {
    padding-top: 1rem;
  }

  .panel {
    padding: 0.9rem;
  }

  .button {
    width: 100%;
  }

  .mode-switch {
    width: 100%;
    justify-content: space-between;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
    scroll-behavior: auto !important;
  }
}
`

export const Layout = ({ pageTitle, theme, children }: LayoutProps) => (
  <html lang="en">
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{pageTitle}</title>
      <style>{baseStyles}</style>
    </head>
    <body class={`theme-${theme}`}>{children}</body>
  </html>
)

export const Section = ({ section }: { section: PortfolioSection }) => {
  switch (section.type) {
    case 'hero':
      return (
        <section class="panel hero-panel stack">
          {section.eyebrow ? <p class="eyebrow">{section.eyebrow}</p> : null}
          <h2>{section.heading}</h2>
          <p class="lead">{section.subheading}</p>
          {section.ctaHref && section.ctaLabel ? (
            <div class="row">
              <a class="button" href={section.ctaHref}>
                {section.ctaLabel}
              </a>
            </div>
          ) : null}
        </section>
      )

    case 'projects':
      return (
        <section class="panel stack">
          <h2>{section.heading}</h2>
          {section.items.length === 0 ? (
            <div class="muted-box">
              <p>Add your first project.</p>
              <div class="row">
                <a class="button ghost" href="/admin">
                  Add your first project
                </a>
              </div>
            </div>
          ) : (
            <ul class="projects-grid">
              {section.items.map((item, index) => (
                <li class="project-item stack" key={`${item.name}-${index}`}>
                  {item.tag ? <span class="tag">{item.tag}</span> : null}
                  <h3>{item.name}</h3>
                  <p>{item.summary}</p>
                  {item.url ? (
                    <div class="row">
                      <a class="button ghost" href={item.url} target="_blank" rel="noreferrer">
                        View project
                      </a>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      )

    case 'contact':
      return (
        <section class="panel stack">
          <h2>{section.heading}</h2>
          <p class="contact-line">
            <a href={`mailto:${section.email}`}>{section.email}</a>
          </p>
          {section.note ? <p class="subtle">{section.note}</p> : null}
        </section>
      )
  }
}

export const PortfolioPage = ({ portfolio }: { portfolio: Portfolio }) => (
  <Layout pageTitle={portfolio.title} theme={portfolio.theme}>
    <main class="site-shell stack">
      <nav class="top-nav row">
        <a class="button ghost" href="/admin">
          Admin
        </a>
      </nav>

      <header class="panel page-header stack">
        <p class="eyebrow">{getThemeName(portfolio.theme)}</p>
        <h1>{portfolio.title}</h1>
        <p class="lead">{portfolio.description}</p>
      </header>

      {portfolio.sections.map((section, index) => (
        <Section key={index} section={section} />
      ))}
    </main>
  </Layout>
)

const FieldError = ({ message, id }: { message?: string; id: string }) =>
  message ? (
    <p class="field-error" id={id}>
      {message}
    </p>
  ) : null

const getErrorByField = (errors: AdminFormError[] | undefined, field: FieldPointer): string | undefined => {
  return errors?.find((error) => error.field === field)?.message
}

const sectionTypes: Array<{ type: SectionType; label: string }> = [
  { type: 'hero', label: 'Hero section' },
  { type: 'projects', label: 'Projects section' },
  { type: 'contact', label: 'Contact section' },
]

const modeSwitch = (mode: 'structured' | 'json') => (
  <div class="mode-switch" role="tablist" aria-label="Editor mode">
    <button
      class={mode === 'structured' ? 'active' : ''}
      name="intent"
      value="mode-structured"
      type="submit"
      formNoValidate={true}
    >
      Structured editor
    </button>
    <button
      class={mode === 'json' ? 'active' : ''}
      name="intent"
      value="mode-json"
      type="submit"
      formNoValidate={true}
    >
      Advanced JSON
    </button>
  </div>
)

const ReviewSection = ({ review }: { review: AdminReviewData }) => {
  const draftCounts = review.draft.sections.reduce<Record<SectionType, number>>(
    (counts, section) => {
      counts[section.type] += 1
      return counts
    },
    { hero: 0, projects: 0, contact: 0 }
  )

  const publishedCounts = review.published.sections.reduce<Record<SectionType, number>>(
    (counts, section) => {
      counts[section.type] += 1
      return counts
    },
    { hero: 0, projects: 0, contact: 0 }
  )

  const draftProjects = getSection<ProjectsSection>(review.draft.sections, 'projects')
  const publishedProjects = getSection<ProjectsSection>(review.published.sections, 'projects')

  return (
    <section class="panel stack" aria-live="polite">
      <h2>Draft vs published</h2>
      <p class="subtle">Review key differences before publishing.</p>

      <div class="review-grid">
        <article class="review-card stack">
          <h3>Draft</h3>
          <ul class="key-value">
            <li>
              <span class="key">Theme:</span>
              <span>{getThemeName(review.draft.theme)}</span>
            </li>
            <li>
              <span class="key">Title:</span>
              <span>{review.draft.title}</span>
            </li>
            <li>
              <span class="key">Hero sections:</span>
              <span>{draftCounts.hero}</span>
            </li>
            <li>
              <span class="key">Projects:</span>
              <span>{draftProjects?.items.length ?? 0}</span>
            </li>
            <li>
              <span class="key">Contact sections:</span>
              <span>{draftCounts.contact}</span>
            </li>
          </ul>
        </article>

        <article class="review-card stack">
          <h3>Published</h3>
          <ul class="key-value">
            <li>
              <span class="key">Theme:</span>
              <span>{getThemeName(review.published.theme)}</span>
            </li>
            <li>
              <span class="key">Title:</span>
              <span>{review.published.title}</span>
            </li>
            <li>
              <span class="key">Hero sections:</span>
              <span>{publishedCounts.hero}</span>
            </li>
            <li>
              <span class="key">Projects:</span>
              <span>{publishedProjects?.items.length ?? 0}</span>
            </li>
            <li>
              <span class="key">Contact sections:</span>
              <span>{publishedCounts.contact}</span>
            </li>
          </ul>
        </article>
      </div>
    </section>
  )
}

export const AdminPage = ({ portfolio, message, isError, formValues, errors, review }: AdminPageProps) => {
  const titleError = getErrorByField(errors, 'title')
  const descriptionError = getErrorByField(errors, 'description')
  const themeError = getErrorByField(errors, 'theme')

  const heroHeadingError = getErrorByField(errors, 'sections.hero.heading')
  const heroSubheadingError = getErrorByField(errors, 'sections.hero.subheading')
  const heroCtaHrefError = getErrorByField(errors, 'sections.hero.ctaHref')

  const projectsHeadingError = getErrorByField(errors, 'sections.projects.heading')
  const projectsItemsError = getErrorByField(errors, 'sections.projects.items')

  const contactHeadingError = getErrorByField(errors, 'sections.contact.heading')
  const contactEmailError = getErrorByField(errors, 'sections.contact.email')

  const sectionsJsonError = getErrorByField(errors, 'sections-json')

  return (
    <Layout pageTitle="Portfolio CMS Admin" theme="admin">
      <main class="site-shell stack">
        <nav class="top-nav row">
          <a class="button ghost" href="/" target="_blank" rel="noreferrer">
            View live site
          </a>
          <a class="button ghost" href="/api/portfolio" target="_blank" rel="noreferrer">
            View API JSON
          </a>
          {review && (
            <a class="review-modal-trigger" href="#review" title="Compare draft vs published">
              Compare draft
            </a>
          )}
        </nav>

        <header class="panel page-header stack">
          <p class="eyebrow">Secure editor</p>
          <h1>Portfolio admin</h1>
          <p class="lead">Edit your portfolio content. Save changes as draft, review, then publish live.</p>
        </header>

        {message ? <div class={`flash${isError ? ' error' : ''}`}>{message}</div> : null}

        {errors && errors.length > 0 ? (
          <section class="panel error-summary stack" role="alert" aria-live="polite">
            <h2>Issues to fix ({errors.length})</h2>
            <ul>
              {errors.map((error, index) => (
                <li key={`${error.field}-${index}`}>
                  <a href={`#${error.field}`}>{error.message}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {review ? <ReviewSection review={review} /> : null}

        <form method="post" action="/admin/save" class="panel stack">
          <input type="hidden" name="sections-mode-current" value={formValues.sectionsMode} />

          <div class="editor-header">
            <h2>Draft editor</h2>
            {modeSwitch(formValues.sectionsMode)}
          </div>
          <p class="editor-mode-hint">
            {formValues.sectionsMode === 'structured'
              ? 'Guided editing with field-by-field validation. Switch to JSON for advanced customization.'
              : 'Raw JSON editing for power users. Switch to Structured for guided field editing.'}
          </p>

          <details class="global-settings" open>
            <summary>Portfolio settings</summary>
            <div class="global-settings-fields">
              <div class="field">
                <label class="label" for="title">
                  Portfolio title
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  required
                  value={formValues.title}
                  aria-invalid={titleError ? 'true' : undefined}
                  aria-describedby={titleError ? 'title-error' : 'title-hint'}
                />
                <FieldError id="title-error" message={titleError} />
                {!titleError ? <p class="field-hint" id="title-hint">Displayed in header and browser title.</p> : null}
              </div>

              <div class="field">
                <label class="label" for="description">
                  Portfolio description
                </label>
                <textarea
                  id="description"
                  name="description"
                  required
                  aria-invalid={descriptionError ? 'true' : undefined}
                  aria-describedby={descriptionError ? 'description-error' : 'description-hint'}
                >
                  {formValues.description}
                </textarea>
                <FieldError id="description-error" message={descriptionError} />
                {!descriptionError ? <p class="field-hint" id="description-hint">One paragraph introducing your work and expertise.</p> : null}
              </div>

              <div class="field">
                <label class="label" for="theme">
                  Visual theme
                </label>
                <select
                  id="theme"
                  name="theme"
                  required
                  aria-invalid={themeError ? 'true' : undefined}
                  aria-describedby={themeError ? 'theme-error' : 'theme-hint'}
                >
                  {themeCatalog.map((theme) => (
                    <option value={theme.id} selected={formValues.theme === theme.id}>
                      {theme.name}
                    </option>
                  ))}
                </select>
                <FieldError id="theme-error" message={themeError} />
                {!themeError ? (
                  <p class="field-hint" id="theme-hint">
                    {themeCatalog.find((theme) => theme.id === formValues.theme)?.note ?? 'Pick a curated visual language.'}
                  </p>
                ) : null}
              </div>
            </div>
          </details>

           {formValues.sectionsMode === 'structured' ? (
             <section class="stack" aria-label="Structured section editor">
               <article class="section-frame stack">
                 <label class="check" for="hero-enabled">
                   <input
                     id="hero-enabled"
                     type="checkbox"
                     name="hero-enabled"
                     value="on"
                     checked={formValues.heroEnabled}
                   />
                   Include hero section
                 </label>

                 <div class="field">
                   <label class="label" for="hero-eyebrow">
                     Hero eyebrow
                   </label>
                   <input id="hero-eyebrow" name="hero-eyebrow" type="text" value={formValues.heroEyebrow} />
                 </div>

                 <div class="field">
                   <label class="label" for="hero-heading">
                     Hero heading
                   </label>
                   <input
                     id="hero-heading"
                     name="hero-heading"
                     type="text"
                     value={formValues.heroHeading}
                     aria-invalid={heroHeadingError ? 'true' : undefined}
                     aria-describedby={heroHeadingError ? 'hero-heading-error' : undefined}
                   />
                   <FieldError id="hero-heading-error" message={heroHeadingError} />
                 </div>

                 <div class="field">
                   <label class="label" for="hero-subheading">
                     Hero subheading
                   </label>
                   <textarea
                     id="hero-subheading"
                     name="hero-subheading"
                     aria-invalid={heroSubheadingError ? 'true' : undefined}
                     aria-describedby={heroSubheadingError ? 'hero-subheading-error' : undefined}
                   >
                     {formValues.heroSubheading}
                   </textarea>
                   <FieldError id="hero-subheading-error" message={heroSubheadingError} />
                 </div>

                 <div class="field">
                   <label class="label" for="hero-cta-label">
                     Hero CTA label
                   </label>
                   <input id="hero-cta-label" name="hero-cta-label" type="text" value={formValues.heroCtaLabel} />
                 </div>

                 <div class="field">
                   <label class="label" for="hero-cta-href">
                     Hero CTA href
                   </label>
                   <input
                     id="hero-cta-href"
                     name="hero-cta-href"
                     type="text"
                     value={formValues.heroCtaHref}
                     aria-invalid={heroCtaHrefError ? 'true' : undefined}
                     aria-describedby={heroCtaHrefError ? 'hero-cta-href-error' : undefined}
                   />
                   <FieldError id="hero-cta-href-error" message={heroCtaHrefError} />
                 </div>
               </article>

               <article class="section-frame stack">
                 <label class="check" for="projects-enabled">
                   <input
                     id="projects-enabled"
                     type="checkbox"
                     name="projects-enabled"
                     value="on"
                     checked={formValues.projectsEnabled}
                   />
                   Include projects section
                 </label>

                 <div class="field">
                   <label class="label" for="projects-heading">
                     Projects heading
                   </label>
                   <input
                     id="projects-heading"
                     name="projects-heading"
                     type="text"
                     value={formValues.projectsHeading}
                     aria-invalid={projectsHeadingError ? 'true' : undefined}
                     aria-describedby={projectsHeadingError ? 'projects-heading-error' : undefined}
                   />
                   <FieldError id="projects-heading-error" message={projectsHeadingError} />
                 </div>

                 <div class="field">
                   <label class="label" for="projects-items">
                     Projects items
                   </label>
                   <textarea
                     id="projects-items"
                     name="projects-items"
                     aria-invalid={projectsItemsError ? 'true' : undefined}
                     aria-describedby={projectsItemsError ? 'projects-items-error' : 'projects-items-hint'}
                   >
                     {formValues.projectsItemsText}
                   </textarea>
                   <FieldError id="projects-items-error" message={projectsItemsError} />
                   {!projectsItemsError ? (
                     <p class="field-hint" id="projects-items-hint">
                       {projectsHint}
                     </p>
                   ) : null}
                 </div>
               </article>

               <article class="section-frame stack">
                 <label class="check" for="contact-enabled">
                   <input
                     id="contact-enabled"
                     type="checkbox"
                     name="contact-enabled"
                     value="on"
                     checked={formValues.contactEnabled}
                   />
                   Include contact section
                 </label>

                 <div class="field">
                   <label class="label" for="contact-heading">
                     Contact heading
                   </label>
                   <input
                     id="contact-heading"
                     name="contact-heading"
                     type="text"
                     value={formValues.contactHeading}
                     aria-invalid={contactHeadingError ? 'true' : undefined}
                     aria-describedby={contactHeadingError ? 'contact-heading-error' : undefined}
                   />
                   <FieldError id="contact-heading-error" message={contactHeadingError} />
                 </div>

                 <div class="field">
                   <label class="label" for="contact-email">
                     Contact email
                   </label>
                   <input
                     id="contact-email"
                     name="contact-email"
                     type="email"
                     value={formValues.contactEmail}
                     aria-invalid={contactEmailError ? 'true' : undefined}
                     aria-describedby={contactEmailError ? 'contact-email-error' : undefined}
                   />
                   <FieldError id="contact-email-error" message={contactEmailError} />
                 </div>

                 <div class="field">
                   <label class="label" for="contact-note">
                     Contact note
                   </label>
                   <textarea id="contact-note" name="contact-note">
                     {formValues.contactNote}
                   </textarea>
                 </div>
               </article>
             </section>
           ) : (
            <section class="stack" aria-label="Advanced JSON editor">
              <div class="field">
                <label class="label" for="sections-json">
                  Sections JSON
                </label>
                <textarea
                  id="sections-json"
                  name="sections-json"
                  required
                  spellcheck={false}
                  aria-invalid={sectionsJsonError ? 'true' : undefined}
                  aria-describedby={sectionsJsonError ? 'sections-json-error' : undefined}
                >
                  {formValues.sectionsJson}
                </textarea>
                <FieldError id="sections-json-error" message={sectionsJsonError} />
              </div>

              <details>
                <summary>Section JSON quick reference</summary>
                <pre>{`[
  {
    "type": "hero",
    "eyebrow": "Selected Work",
    "heading": "Designing useful products",
    "subheading": "I build practical digital experiences.",
    "ctaLabel": "Contact",
    "ctaHref": "mailto:you@example.com"
  },
  {
    "type": "projects",
    "heading": "Projects",
    "items": [
      {
        "name": "Portfolio CMS",
        "summary": "JSON-driven site on Cloudflare Workers",
        "tag": "TypeScript",
        "url": "https://example.com"
      }
    ]
  },
  {
    "type": "contact",
    "heading": "Contact",
    "email": "you@example.com",
    "note": "Open to freelance work"
  }
]`}</pre>
              </details>
            </section>
          )}

          <div class="row">
            <button class="button" type="submit" name="intent" value="save">
              Save draft
            </button>
          </div>
        </form>

        <section class="panel stack">
          <h2>Publish to live</h2>
          <p class="subtle">Your draft is ready to publish. Changes will be visible immediately on your public portfolio.</p>
          <form method="post" action="/admin/publish" class="row">
            <button class="button danger" type="submit">
              Publish live
            </button>
          </form>
          <div class="preview-links">
            <a href="/" target="_blank" rel="noreferrer">
              View public portfolio
            </a>
            <a href="/api/portfolio" target="_blank" rel="noreferrer">
              View API response
            </a>
          </div>
        </section>

        <div class="action-bar">
          <div class="action-bar-actions">
            <button class="button" type="submit" name="intent" value="save" form="admin-form">
              Save draft
            </button>
          </div>
          <span class="auto-save-status saved">Saved on submit</span>
        </div>
      </main>
    </Layout>
  )
}

export const renderPortfolioHtml = (portfolio: Portfolio) => toHtml(<PortfolioPage portfolio={portfolio} />)

export const renderAdminHtml = (portfolio: Portfolio, options?: AdminRenderOptions) =>
  toHtml(
    <AdminPage
      portfolio={portfolio}
      message={options?.message}
      isError={options?.isError}
      formValues={options?.formValues ?? createAdminFormValues(portfolio)}
      errors={options?.errors}
      review={options?.review}
    />
  )
