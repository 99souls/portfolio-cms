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
  --danger: #9f1d1d;
  --danger-bg: #fae8e8;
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
  box-shadow: 0 16px 32px rgba(14, 28, 45, 0.08);
}

.page-header {
  gap: var(--space-2);
}

h1,
h2,
h3 {
  margin: 0;
  font-family: var(--font-display);
  line-height: 1.15;
  letter-spacing: 0.01em;
}

h1 {
  font-size: clamp(1.9rem, 4.7vw, 3.2rem);
}

h2 {
  font-size: clamp(1.3rem, 3vw, 2rem);
}

h3 {
  font-size: clamp(1.05rem, 2.3vw, 1.35rem);
}

p {
  margin: 0;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  border: 1px solid var(--line);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.73rem;
  font-weight: 700;
  color: var(--muted);
  background: var(--surface-2);
}

.lead {
  max-width: 70ch;
  color: var(--muted);
  font-size: clamp(1.02rem, 2.1vw, 1.18rem);
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  border: 1px solid var(--accent);
  border-radius: 999px;
  background: var(--accent);
  color: #fff;
  text-decoration: none;
  padding: 0.55rem 1rem;
  font-weight: 700;
  transition: transform 150ms ease, background-color 150ms ease, color 150ms ease;
}

.button:hover {
  transform: translateY(-1px);
}

.button.ghost {
  background: transparent;
  color: var(--accent);
}

.button.danger {
  background: #7e1616;
  border-color: #7e1616;
}

.hero-panel {
  position: relative;
  overflow: hidden;
}

.hero-panel::after {
  content: "";
  position: absolute;
  width: 220px;
  height: 220px;
  right: -100px;
  top: -100px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--accent) 15%, transparent);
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
  background: var(--surface-2);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  min-height: 160px;
}

.tag {
  display: inline-flex;
  align-self: flex-start;
  border-radius: 999px;
  padding: 0.22rem 0.56rem;
  font-size: 0.73rem;
  font-weight: 700;
  background: color-mix(in srgb, var(--accent) 16%, #fff);
  color: var(--accent-strong);
}

.contact-line {
  font-size: 1.1rem;
  font-weight: 700;
}

.muted-box {
  border: 1px dashed var(--line);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  padding: var(--space-3);
  display: grid;
  gap: var(--space-2);
  color: var(--muted);
}

.flash {
  border-radius: var(--radius-md);
  border: 1px solid color-mix(in srgb, var(--accent) 38%, #fff);
  background: color-mix(in srgb, var(--accent) 10%, #fff);
  color: var(--text);
  padding: 0.75rem 0.9rem;
  font-weight: 600;
}

.flash.error {
  background: var(--danger-bg);
  border-color: color-mix(in srgb, var(--danger) 26%, #fff);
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
  font-size: 0.9rem;
  font-weight: 700;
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
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: #fff;
  color: var(--text);
  padding: 0.62rem 0.72rem;
  font: 400 0.96rem/1.45 var(--font-body);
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
}

.error-summary ul {
  margin: 0.2rem 0 0;
  padding-left: 1.1rem;
}

.mode-switch {
  display: inline-flex;
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 0.2rem;
  background: var(--surface-2);
  gap: 0.25rem;
}

.mode-switch button {
  border: 0;
  border-radius: 999px;
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
  font-weight: 700;
  background: transparent;
  color: var(--muted);
}

.mode-switch .active {
  background: #fff;
  color: var(--accent-strong);
  border: 1px solid var(--line);
}

.section-frame {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  padding: 0.9rem;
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
  --bg: #f2f5f7;
  --surface: #ffffff;
  --surface-2: #f7fafc;
  --text: #14202d;
  --muted: #57697d;
  --line: #d1dbe6;
  --accent: #1a5f9c;
  --accent-strong: #12406a;
  --radius-lg: 8px;
  --radius-md: 6px;
}

.theme-swiss .page-header {
  border-left: 8px solid var(--accent);
}

.theme-swiss .eyebrow,
.theme-swiss .tag {
  border-radius: 3px;
}

.theme-bauhaus {
  --font-body: "Futura", "Century Gothic", "Trebuchet MS", sans-serif;
  --font-display: "Futura", "Century Gothic", "Trebuchet MS", sans-serif;
  --bg: #fcf4df;
  --surface: #fff8ea;
  --surface-2: #fffdf7;
  --text: #141414;
  --muted: #4b4b4b;
  --line: #1d1d1d;
  --accent: #165c9d;
  --accent-strong: #0f3f6d;
  --radius-lg: 5px;
  --radius-md: 5px;
}

.theme-bauhaus .panel {
  border-width: 2px;
  box-shadow: 7px 7px 0 #111;
}

.theme-bauhaus .page-header {
  background: linear-gradient(150deg, #f7e4ad 0 58%, #1d4e89 58% 78%, #f7f7f7 78%);
}

.theme-bauhaus .hero-panel {
  background: linear-gradient(132deg, #fff 0 70%, #df3f30 70%);
}

.theme-bauhaus .button {
  background: #df3f30;
  border-color: #df3f30;
}

.theme-brutalist {
  --font-body: "Arial", "Helvetica", sans-serif;
  --font-display: "Arial Black", "Impact", sans-serif;
  --bg: #ececec;
  --surface: #ffffff;
  --surface-2: #ffffff;
  --text: #000000;
  --muted: #1a1a1a;
  --line: #000000;
  --accent: #ff2b2b;
  --accent-strong: #910c0c;
  --radius-lg: 0;
  --radius-md: 0;
}

.theme-brutalist .panel {
  border: 3px solid #000;
  box-shadow: none;
}

.theme-brutalist .button {
  border-radius: 0;
  border-width: 2px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.theme-brutalist .page-header,
.theme-brutalist .hero-panel {
  background: #fff200;
}

.theme-warm-craft {
  --font-body: "Palatino Linotype", "Book Antiqua", "Garamond", serif;
  --font-display: "Optima", "Palatino Linotype", serif;
  --bg: #f4ecdf;
  --surface: #fff8ef;
  --surface-2: #fef5e8;
  --text: #3c2b1f;
  --muted: #6f5849;
  --line: #cbb49c;
  --accent: #7d4a2f;
  --accent-strong: #563320;
  --radius-lg: 20px;
  --radius-md: 14px;
}

.theme-warm-craft .panel {
  box-shadow: 0 14px 28px rgba(71, 46, 31, 0.12);
}

.theme-warm-craft .page-header {
  background: linear-gradient(180deg, #fffdf6, #fff4e3);
}

.theme-admin {
  --font-body: "Avenir Next", "Segoe UI", sans-serif;
  --font-display: "Avenir Next", "Segoe UI", sans-serif;
  --bg: #f2f4f8;
  --surface: #ffffff;
  --surface-2: #f7f9fc;
  --text: #1a2533;
  --muted: #58667a;
  --line: #cfdae7;
  --accent: #0f6b77;
  --accent-strong: #09444c;
  --radius-lg: 14px;
  --radius-md: 10px;
}

.theme-admin .page-header {
  border-left: 6px solid var(--accent);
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
        </nav>

        <header class="panel page-header stack">
          <p class="eyebrow">Secure editor</p>
          <h1>Portfolio admin</h1>
          <p class="lead">Edit content with structured controls or advanced JSON. Save your draft, review changes, then publish.</p>
        </header>

        {message ? <div class={`flash${isError ? ' error' : ''}`}>{message}</div> : null}

        {errors && errors.length > 0 ? (
          <section class="panel error-summary stack" role="alert" aria-live="polite">
            <h2>Fix the following fields</h2>
            <ul>
              {errors.map((error, index) => (
                <li key={`${error.field}-${index}`}>{error.message}</li>
              ))}
            </ul>
          </section>
        ) : null}

        {review ? <ReviewSection review={review} /> : null}

        <form method="post" action="/admin/save" class="panel stack">
          <input type="hidden" name="sections-mode-current" value={formValues.sectionsMode} />

          <div class="row">
            <h2>Draft editor</h2>
            {modeSwitch(formValues.sectionsMode)}
          </div>

          <div class="field">
            <label class="label" for="title">
              Title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={formValues.title}
              aria-invalid={titleError ? 'true' : undefined}
              aria-describedby={titleError ? 'title-error' : undefined}
            />
            <FieldError id="title-error" message={titleError} />
            {!titleError ? <p class="field-hint">Displayed in the header and browser title.</p> : null}
          </div>

          <div class="field">
            <label class="label" for="description">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              required
              aria-invalid={descriptionError ? 'true' : undefined}
              aria-describedby={descriptionError ? 'description-error' : undefined}
            >
              {formValues.description}
            </textarea>
            <FieldError id="description-error" message={descriptionError} />
            {!descriptionError ? <p class="field-hint">One concise paragraph introducing your work.</p> : null}
          </div>

          <div class="field">
            <label class="label" for="theme">
              Default theme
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
                Pick a curated visual language for your public portfolio.
              </p>
            ) : null}
            <p class="field-hint">{themeCatalog.find((theme) => theme.id === formValues.theme)?.note ?? 'Curated theme.'}</p>
          </div>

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
          <h2>Publish</h2>
          <p class="subtle">Review your draft summary above, then publish. Publishing copies draft JSON and clears edge cache for HTML and API routes.</p>
          <form method="post" action="/admin/publish" class="row">
            <button class="button danger" type="submit">
              Publish live
            </button>
          </form>
          <div class="preview-links">
            <a href="/" target="_blank" rel="noreferrer">
              Open public page
            </a>
            <a href="/api/portfolio" target="_blank" rel="noreferrer">
              Open public API
            </a>
          </div>
        </section>

        <section class="panel stack">
          <h2>Section inventory</h2>
          <ul class="key-value">
            {sectionTypes.map((item) => {
              const count = portfolio.sections.filter((section) => section.type === item.type).length
              return (
                <li key={item.type}>
                  <span class="key">{item.label}:</span>
                  <span>{count}</span>
                </li>
              )
            })}
          </ul>
        </section>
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
