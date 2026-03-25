import type { Context } from 'hono'
import type { AppEnv } from './index'
import { CACHE_TTL } from './constants'
import { createPortfolioKv } from './kv'
import { createAdminFormValues, renderAdminHtml, renderPortfolioHtml, type AdminFormError, type AdminFormValues } from './render'
import {
  PortfolioSchema,
  ThemeSchema,
  createPlaceholderPortfolio,
  type ContactSection,
  type HeroSection,
  type Portfolio,
  type PortfolioSection,
  type ProjectsSection,
  type Project,
} from './types'

const CACHE_CONTROL_VALUE = `public, max-age=0, s-maxage=${CACHE_TTL}`

const buildCacheKey = (c: Context<AppEnv>, pathname: '/' | '/api/portfolio'): Request => {
  const url = new URL(c.req.url)
  url.pathname = pathname
  url.search = ''
  url.hash = ''
  return new Request(url.toString(), { method: 'GET' })
}

const withEdgeCache = async (
  c: Context<AppEnv>,
  cacheKey: Request,
  responseFactory: () => Promise<Response>
): Promise<Response> => {
  const cached = await c.env.caches.default.match(cacheKey)
  if (cached) {
    return cached
  }

  const response = await responseFactory()
  response.headers.set('Cache-Control', CACHE_CONTROL_VALUE)
  c.executionCtx.waitUntil(c.env.caches.default.put(cacheKey, response.clone()))
  return response
}

const getAdminPortfolio = async (c: Context<AppEnv>) => {
  const kv = createPortfolioKv(c.env.PORTFOLIO_KV)
  return (await kv.getDraft()) ?? createPlaceholderPortfolio()
}

const getPublishedPortfolio = async (c: Context<AppEnv>) => {
  const kv = createPortfolioKv(c.env.PORTFOLIO_KV)
  return (await kv.getPublished()) ?? createPlaceholderPortfolio()
}

const parseBoolean = (
  formData: FormData,
  key: string,
  fallback: boolean,
  preserveMissing: boolean
): boolean => {
  if (!formData.has(key)) {
    return preserveMissing ? fallback : false
  }

  return formData.get(key) === 'on'
}

const getString = (formData: FormData, key: string): string => String(formData.get(key) ?? '').trim()

const getRawValue = (formData: FormData, key: string, fallback: string): string => {
  if (!formData.has(key)) {
    return fallback
  }

  return String(formData.get(key) ?? '')
}

const parseProjectsItemsText = (projectsItemsText: string): { items: Project[]; error?: string } => {
  if (!projectsItemsText) {
    return { items: [] }
  }

  const rows = projectsItemsText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  const items: Project[] = []

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]
    const parts = row.split('|').map((part) => part.trim())

    if (parts.length < 2) {
      return {
        items: [],
        error: `sections.projects.items line ${i + 1}: expected "name | summary | tag(optional) | url(optional)"`,
      }
    }

    const [name, summary, tag = '', url = ''] = parts

    const item: Project = {
      name,
      summary,
    }

    if (tag) {
      item.tag = tag
    }

    if (url) {
      item.url = url
    }

    items.push(item)
  }

  return { items }
}

const inferMode = (formData: FormData): 'structured' | 'json' => {
  const current = getString(formData, 'sections-mode-current')
  const intent = getString(formData, 'intent')

  if (intent === 'mode-structured') {
    return 'structured'
  }

  if (intent === 'mode-json') {
    return 'json'
  }

  return current === 'json' ? 'json' : 'structured'
}

const buildFormValues = (formData: FormData, fallback: Portfolio, preserveMissingChecks: boolean): AdminFormValues => {
  const defaults = createAdminFormValues(fallback)

  return {
    title: getRawValue(formData, 'title', defaults.title),
    description: getRawValue(formData, 'description', defaults.description),
    theme: getRawValue(formData, 'theme', defaults.theme),
    sectionsJson: getRawValue(formData, 'sections-json', defaults.sectionsJson),
    sectionsMode: inferMode(formData),
    heroEnabled: parseBoolean(formData, 'hero-enabled', defaults.heroEnabled, preserveMissingChecks),
    heroEyebrow: getRawValue(formData, 'hero-eyebrow', defaults.heroEyebrow),
    heroHeading: getRawValue(formData, 'hero-heading', defaults.heroHeading),
    heroSubheading: getRawValue(formData, 'hero-subheading', defaults.heroSubheading),
    heroCtaLabel: getRawValue(formData, 'hero-cta-label', defaults.heroCtaLabel),
    heroCtaHref: getRawValue(formData, 'hero-cta-href', defaults.heroCtaHref),
    projectsEnabled: parseBoolean(formData, 'projects-enabled', defaults.projectsEnabled, preserveMissingChecks),
    projectsHeading: getRawValue(formData, 'projects-heading', defaults.projectsHeading),
    projectsItemsText: getRawValue(formData, 'projects-items', defaults.projectsItemsText),
    contactEnabled: parseBoolean(formData, 'contact-enabled', defaults.contactEnabled, preserveMissingChecks),
    contactHeading: getRawValue(formData, 'contact-heading', defaults.contactHeading),
    contactEmail: getRawValue(formData, 'contact-email', defaults.contactEmail),
    contactNote: getRawValue(formData, 'contact-note', defaults.contactNote),
  }
}

const mapIssueToError = (issuePath: string, message: string, sections: PortfolioSection[]): AdminFormError => {
  if (issuePath === 'title') {
    return { field: 'title', message: `Title: ${message}` }
  }

  if (issuePath === 'description') {
    return { field: 'description', message: `Description: ${message}` }
  }

  if (issuePath === 'theme') {
    return { field: 'theme', message: 'Theme: choose one of the available themes.' }
  }

  if (issuePath === 'sections') {
    return { field: 'sections-json', message: `sections: ${message}` }
  }

  const parts = issuePath.split('.')
  const sectionIndex = Number(parts[1])
  const key = parts[2]
  const section = Number.isInteger(sectionIndex) ? sections[sectionIndex] : undefined

  if (section?.type === 'hero') {
    if (key === 'heading') {
      return { field: 'sections.hero.heading', message: `Hero heading: ${message}` }
    }

    if (key === 'subheading') {
      return { field: 'sections.hero.subheading', message: `Hero subheading: ${message}` }
    }

    if (key === 'ctaHref') {
      return { field: 'sections.hero.ctaHref', message: `Hero CTA href: ${message}` }
    }
  }

  if (section?.type === 'projects') {
    if (key === 'heading') {
      return { field: 'sections.projects.heading', message: `Projects heading: ${message}` }
    }

    if (issuePath.includes('items')) {
      return { field: 'sections.projects.items', message: `${issuePath}: ${message}` }
    }
  }

  if (section?.type === 'contact') {
    if (key === 'heading') {
      return { field: 'sections.contact.heading', message: `Contact heading: ${message}` }
    }

    if (key === 'email') {
      return { field: 'sections.contact.email', message: `Contact email: ${message}` }
    }
  }

  return { field: 'sections-json', message: `${issuePath}: ${message}` }
}

const buildSectionsFromStructured = (formValues: AdminFormValues): { sections: PortfolioSection[]; errors: AdminFormError[] } => {
  const errors: AdminFormError[] = []
  const sections: PortfolioSection[] = []

  if (formValues.heroEnabled) {
    const heroHeading = formValues.heroHeading.trim()
    const heroSubheading = formValues.heroSubheading.trim()
    const heroCtaLabel = formValues.heroCtaLabel.trim()
    const heroCtaHref = formValues.heroCtaHref.trim()

    if (!heroHeading) {
      errors.push({ field: 'sections.hero.heading', message: 'Hero heading is required when Hero section is enabled.' })
    }

    if (!heroSubheading) {
      errors.push({ field: 'sections.hero.subheading', message: 'Hero subheading is required when Hero section is enabled.' })
    }

    if ((heroCtaLabel && !heroCtaHref) || (!heroCtaLabel && heroCtaHref)) {
      errors.push({
        field: 'sections.hero.ctaHref',
        message: 'Hero CTA requires both label and href, or both left blank.',
      })
    }

    const hero: HeroSection = {
      type: 'hero',
      heading: heroHeading,
      subheading: heroSubheading,
    }

    const eyebrow = formValues.heroEyebrow.trim()
    if (eyebrow) {
      hero.eyebrow = eyebrow
    }

    if (heroCtaLabel && heroCtaHref) {
      hero.ctaLabel = heroCtaLabel
      hero.ctaHref = heroCtaHref
    }

    sections.push(hero)
  }

  if (formValues.projectsEnabled) {
    const projectsHeading = formValues.projectsHeading.trim()
    if (!projectsHeading) {
      errors.push({
        field: 'sections.projects.heading',
        message: 'Projects heading is required when Projects section is enabled.',
      })
    }

    const parsedItems = parseProjectsItemsText(formValues.projectsItemsText.trim())

    if (parsedItems.error) {
      errors.push({ field: 'sections.projects.items', message: parsedItems.error })
    }

    const projects: ProjectsSection = {
      type: 'projects',
      heading: projectsHeading,
      items: parsedItems.items,
    }

    sections.push(projects)
  }

  if (formValues.contactEnabled) {
    const contactHeading = formValues.contactHeading.trim()
    const contactEmail = formValues.contactEmail.trim()

    if (!contactHeading) {
      errors.push({ field: 'sections.contact.heading', message: 'Contact heading is required when Contact section is enabled.' })
    }

    if (!contactEmail) {
      errors.push({ field: 'sections.contact.email', message: 'Contact email is required when Contact section is enabled.' })
    }

    const contact: ContactSection = {
      type: 'contact',
      heading: contactHeading,
      email: contactEmail,
    }

    const contactNote = formValues.contactNote.trim()
    if (contactNote) {
      contact.note = contactNote
    }

    sections.push(contact)
  }

  if (sections.length === 0) {
    errors.push({
      field: 'sections-json',
      message: 'Enable at least one section (hero, projects, or contact).',
    })
  }

  return { sections, errors }
}

const parseSectionsByMode = (
  formValues: AdminFormValues
): { sections: PortfolioSection[] | null; errors: AdminFormError[] } => {
  if (formValues.sectionsMode === 'json') {
    const raw = formValues.sectionsJson.trim()

    if (!raw) {
      return {
        sections: null,
        errors: [{ field: 'sections-json', message: 'Sections JSON cannot be empty in Advanced JSON mode.' }],
      }
    }

    try {
      const parsedSections = JSON.parse(raw)

      if (!Array.isArray(parsedSections)) {
        return {
          sections: null,
          errors: [{ field: 'sections-json', message: 'Sections JSON must be a JSON array.' }],
        }
      }

      return {
        sections: parsedSections as PortfolioSection[],
        errors: [],
      }
    } catch {
      return {
        sections: null,
        errors: [{ field: 'sections-json', message: 'Sections JSON must be valid JSON array syntax.' }],
      }
    }
  }

  const structured = buildSectionsFromStructured(formValues)
  if (structured.errors.length > 0) {
    return {
      sections: null,
      errors: structured.errors,
    }
  }

  return {
    sections: structured.sections,
    errors: [],
  }
}

const buildAdminResponse = async (
  c: Context<AppEnv>,
  portfolio: Portfolio,
  options: {
    status?: 400
    message?: string
    isError?: boolean
    formValues?: AdminFormValues
    errors?: AdminFormError[]
    review?: { draft: Portfolio; published: Portfolio }
  }
): Promise<Response> => {
  const html = await renderAdminHtml(portfolio, {
    message: options.message,
    isError: options.isError,
    formValues: options.formValues,
    errors: options.errors,
    review: options.review,
  })

  if (options.status) {
    return c.html(html, 400)
  }

  return c.html(html)
}

const publicHome = async (c: Context<AppEnv>): Promise<Response> => {
  const cacheKey = buildCacheKey(c, '/')

  return withEdgeCache(c, cacheKey, async () => {
    const portfolio = await getPublishedPortfolio(c)
    const html = await renderPortfolioHtml(portfolio)
    return c.html(html)
  })
}

const publicApi = async (c: Context<AppEnv>): Promise<Response> => {
  const cacheKey = buildCacheKey(c, '/api/portfolio')

  return withEdgeCache(c, cacheKey, async () => {
    const portfolio = await getPublishedPortfolio(c)

    return new Response(JSON.stringify(portfolio, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
    })
  })
}

const adminPage = async (c: Context<AppEnv>): Promise<Response> => {
  const draft = await getAdminPortfolio(c)
  const published = await getPublishedPortfolio(c)

  return buildAdminResponse(c, draft, {
    review: {
      draft,
      published,
    },
  })
}

const adminSave = async (c: Context<AppEnv>): Promise<Response> => {
  const kv = createPortfolioKv(c.env.PORTFOLIO_KV)
  const existingDraft = await getAdminPortfolio(c)
  const published = await getPublishedPortfolio(c)
  const formData = await c.req.formData()
  const intent = getString(formData, 'intent')
  const preserveMissingChecks = intent === 'mode-structured' || intent === 'mode-json'
  const formValues = buildFormValues(formData, existingDraft, preserveMissingChecks)

  if (intent === 'mode-structured') {
    formValues.sectionsMode = 'structured'
  }

  if (intent === 'mode-json') {
    formValues.sectionsMode = 'json'
  }

  if (intent === 'mode-structured' || intent === 'mode-json') {
    return buildAdminResponse(c, existingDraft, {
      formValues,
      review: {
        draft: existingDraft,
        published,
      },
    })
  }

  const sectionsResult = parseSectionsByMode(formValues)
  if (!sectionsResult.sections || sectionsResult.errors.length > 0) {
    return buildAdminResponse(c, existingDraft, {
      status: 400,
      message: 'Please fix the highlighted fields.',
      isError: true,
      formValues,
      errors: sectionsResult.errors,
      review: {
        draft: existingDraft,
        published,
      },
    })
  }

  const parsedTheme = ThemeSchema.safeParse(formValues.theme)
  if (!parsedTheme.success) {
    return buildAdminResponse(c, existingDraft, {
      status: 400,
      message: 'Theme selection is invalid.',
      isError: true,
      formValues,
      errors: [{ field: 'theme', message: 'Theme: choose a valid default theme.' }],
      review: {
        draft: existingDraft,
        published,
      },
    })
  }

  const parsedPortfolio = PortfolioSchema.safeParse({
    title: formValues.title.trim(),
    description: formValues.description.trim(),
    theme: parsedTheme.data,
    sections: sectionsResult.sections,
  })

  if (!parsedPortfolio.success) {
    const issues = parsedPortfolio.error.issues
    const errors = issues.map((issue) =>
      mapIssueToError(
        issue.path
          .map((part) => String(part))
          .join('.'),
        issue.message,
        sectionsResult.sections ?? []
      )
    )

    return buildAdminResponse(c, existingDraft, {
      status: 400,
      message: 'Please fix the highlighted fields.',
      isError: true,
      formValues,
      errors,
      review: {
        draft: existingDraft,
        published,
      },
    })
  }

  await kv.saveDraft(parsedPortfolio.data)

  const savedValues = createAdminFormValues(parsedPortfolio.data)
  savedValues.sectionsMode = formValues.sectionsMode

  return buildAdminResponse(c, parsedPortfolio.data, {
    message: 'Draft saved.',
    formValues: savedValues,
    review: {
      draft: parsedPortfolio.data,
      published,
    },
  })
}

const adminPublish = async (c: Context<AppEnv>): Promise<Response> => {
  const kv = createPortfolioKv(c.env.PORTFOLIO_KV)
  const draft = await getAdminPortfolio(c)
  const publishedBefore = await getPublishedPortfolio(c)
  const published = await kv.publishDraft()

  if (!published) {
    return buildAdminResponse(c, draft, {
      status: 400,
      message: 'Nothing to publish. Save a valid draft first.',
      isError: true,
      review: {
        draft,
        published: publishedBefore,
      },
    })
  }

  await Promise.all([
    c.env.caches.default.delete(buildCacheKey(c, '/')),
    c.env.caches.default.delete(buildCacheKey(c, '/api/portfolio')),
  ])

  return buildAdminResponse(c, published, {
    message: 'Published successfully. Public cache purged.',
    review: {
      draft: published,
      published,
    },
  })
}

export const routes = {
  publicHome,
  publicApi,
  adminPage,
  adminSave,
  adminPublish,
}
