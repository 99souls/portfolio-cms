import assert from 'node:assert/strict'
import { timingSafeEqual as nodeTimingSafeEqual } from 'node:crypto'
import test from 'node:test'
import { app, type WorkerBindings } from './index'
import { KV_KEYS } from './constants'
import { PortfolioSchema, type Portfolio } from './types'

const toBytes = (value: ArrayBuffer | ArrayBufferView): Uint8Array => {
  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value)
  }

  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
}

const ensureRuntimePolyfills = () => {
  const globalScope = globalThis as {
    atob?: (value: string) => string
  }

  if (!globalScope.atob) {
    globalScope.atob = (value: string): string => Buffer.from(value, 'base64').toString('binary')
  }

  type SubtleWithTiming = SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView) => boolean
  }

  const subtle = crypto.subtle as SubtleWithTiming
  if (!subtle.timingSafeEqual) {
    Object.defineProperty(subtle, 'timingSafeEqual', {
      value: (a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean => {
        const left = Buffer.from(toBytes(a))
        const right = Buffer.from(toBytes(b))

        if (left.byteLength !== right.byteLength) {
          return false
        }

        return nodeTimingSafeEqual(left, right)
      },
    })
  }
}

ensureRuntimePolyfills()

class MemoryKV {
  store = new Map<string, string>()

  async get(key: string): Promise<string | null> {
    return this.store.get(key) ?? null
  }

  async put(key: string, value: string): Promise<void> {
    this.store.set(key, value)
  }
}

class MemoryCache {
  store = new Map<string, Response>()
  puts: string[] = []
  deletes: string[] = []

  toKey(input: RequestInfo | URL): string {
    const request = input instanceof Request ? input : new Request(input.toString())
    return `${request.method}:${new URL(request.url).toString()}`
  }

  async match(input: RequestInfo | URL): Promise<Response | undefined> {
    const key = this.toKey(input)
    const value = this.store.get(key)
    return value ? value.clone() : undefined
  }

  async put(input: RequestInfo | URL, response: Response): Promise<void> {
    const key = this.toKey(input)
    this.puts.push(key)
    this.store.set(key, response.clone())
  }

  async delete(input: RequestInfo | URL): Promise<boolean> {
    const key = this.toKey(input)
    this.deletes.push(key)
    return this.store.delete(key)
  }
}

type TestExecutionContext = ExecutionContext & {
  flush: () => Promise<void>
}

const createExecutionContext = (): TestExecutionContext => {
  const pending: Promise<unknown>[] = []

  return {
    waitUntil(promise: Promise<unknown>): void {
      pending.push(promise)
    },
    passThroughOnException(): void {},
    props: {},
    async flush(): Promise<void> {
      await Promise.all(pending.splice(0))
    },
  }
}

type TestRuntime = {
  kv: MemoryKV
  cache: MemoryCache
  env: WorkerBindings & { caches: { default: Cache } }
  ctx: TestExecutionContext
}

const createRuntime = (): TestRuntime => {
  const kv = new MemoryKV()
  const cache = new MemoryCache()
  const ctx = createExecutionContext()

  return {
    kv,
    cache,
    env: {
      PORTFOLIO_KV: kv as unknown as KVNamespace,
      ADMIN_PASSWORD: 'dev',
      caches: {
        default: cache as unknown as Cache,
      },
    },
    ctx,
  }
}

const request = async (runtime: TestRuntime, url: string, init?: RequestInit): Promise<Response> => {
  const response = await app.request(url, init, runtime.env, runtime.ctx)
  await runtime.ctx.flush()
  return response
}

const authHeader = (password = 'dev'): string => {
  const raw = Buffer.from(`admin:${password}`, 'utf8').toString('base64')
  return `Basic ${raw}`
}

const structuredPortfolioBody = (): URLSearchParams => {
  const body = new URLSearchParams()
  body.set('intent', 'save')
  body.set('sections-mode-current', 'structured')
  body.set('title', 'Structured Portfolio')
  body.set('description', 'Structured form save works.')
  body.set('theme', 'warm-craft')
  body.set('hero-enabled', 'on')
  body.set('hero-eyebrow', 'Studio')
  body.set('hero-heading', 'Design systems')
  body.set('hero-subheading', 'Building useful products')
  body.set('hero-cta-label', 'Contact')
  body.set('hero-cta-href', 'mailto:ocean@example.com')
  body.set('projects-enabled', 'on')
  body.set('projects-heading', 'Selected Work')
  body.set('projects-items', 'Portfolio CMS | JSON-driven worker app | TypeScript | https://example.com')
  body.set('contact-enabled', 'on')
  body.set('contact-heading', 'Contact')
  body.set('contact-email', 'ocean@example.com')
  body.set('contact-note', 'Open to new opportunities')
  return body
}

const jsonPortfolioBody = (title: string): URLSearchParams => {
  const body = new URLSearchParams()
  body.set('intent', 'save')
  body.set('sections-mode-current', 'json')
  body.set('title', title)
  body.set('description', 'Saved from advanced mode.')
  body.set('theme', 'bauhaus')
  body.set(
    'sections-json',
    JSON.stringify([
      {
        type: 'hero',
        heading: 'JSON heading',
        subheading: 'JSON subheading',
        eyebrow: 'JSON',
      },
      {
        type: 'projects',
        heading: 'Projects',
        items: [
          {
            name: 'JSON Project',
            summary: 'Advanced mode project',
            url: 'https://example.com',
          },
        ],
      },
      {
        type: 'contact',
        heading: 'Contact',
        email: 'ocean@example.com',
      },
    ])
  )
  return body
}

const readDraft = (runtime: TestRuntime): Portfolio => {
  const raw = runtime.kv.store.get(KV_KEYS.draft)
  assert.ok(raw)
  return PortfolioSchema.parse(JSON.parse(raw!))
}

test('GET / and /api/portfolio render placeholder with cache header when KV is empty', async () => {
  const runtime = createRuntime()

  const homeResponse = await request(runtime, 'http://example.com/')
  assert.equal(homeResponse.status, 200)
  assert.equal(homeResponse.headers.get('Cache-Control'), 'public, max-age=0, s-maxage=3600')
  const homeHtml = await homeResponse.text()
  assert.match(homeHtml, /Add your first project/)

  const apiResponse = await request(runtime, 'http://example.com/api/portfolio')
  assert.equal(apiResponse.status, 200)
  assert.equal(apiResponse.headers.get('Cache-Control'), 'public, max-age=0, s-maxage=3600')
  const apiJson = (await apiResponse.json()) as Portfolio
  assert.equal(apiJson.theme, 'swiss')
  assert.equal(apiJson.title, 'Your Portfolio')
})

test('admin endpoints enforce basic auth and allow valid credentials', async () => {
  const runtime = createRuntime()

  const unauthorized = await request(runtime, 'http://example.com/admin')
  assert.equal(unauthorized.status, 401)
  assert.equal(unauthorized.headers.get('WWW-Authenticate'), 'Basic realm="Portfolio Admin"')

  const wrongPassword = await request(runtime, 'http://example.com/admin', {
    headers: {
      Authorization: authHeader('wrong'),
    },
  })
  assert.equal(wrongPassword.status, 401)

  const authorized = await request(runtime, 'http://example.com/admin', {
    headers: {
      Authorization: authHeader('dev'),
    },
  })
  assert.equal(authorized.status, 200)
})

test('structured save persists draft and returns review context', async () => {
  const runtime = createRuntime()
  const body = structuredPortfolioBody()

  const response = await request(runtime, 'http://example.com/admin/save', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })

  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /Draft saved\./)
  assert.match(html, /Draft vs published/)

  const draft = readDraft(runtime)
  assert.equal(draft.title, 'Structured Portfolio')
  assert.equal(draft.theme, 'warm-craft')
  assert.equal(draft.sections.length, 3)
  assert.equal(draft.sections[1]?.type, 'projects')

  const projects = draft.sections[1]
  if (projects?.type === 'projects') {
    assert.equal(projects.items.length, 1)
    assert.equal(projects.items[0]?.tag, 'TypeScript')
  }
})

test('structured save returns targeted validation errors', async () => {
  const runtime = createRuntime()
  const body = new URLSearchParams()
  body.set('intent', 'save')
  body.set('sections-mode-current', 'structured')
  body.set('title', 'Broken')
  body.set('description', 'Broken payload')
  body.set('theme', 'swiss')
  body.set('projects-enabled', 'on')
  body.set('projects-heading', 'Work')
  body.set('projects-items', 'Only Name')
  body.set('contact-enabled', 'on')
  body.set('contact-heading', 'Contact')
  body.set('contact-email', '')

  const response = await request(runtime, 'http://example.com/admin/save', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })

  assert.equal(response.status, 400)
  const html = await response.text()
  assert.match(html, /sections\.projects\.items line 1/)
  assert.match(html, /Contact email is required when Contact section is enabled\./)
  assert.match(html, /role="alert"/)
})

test('mode toggle does not save draft content', async () => {
  const runtime = createRuntime()

  const seed = PortfolioSchema.parse({
    title: 'Seed Draft',
    description: 'Existing draft',
    theme: 'swiss',
    sections: [
      {
        type: 'hero',
        heading: 'Seed',
        subheading: 'Seeded draft',
      },
    ],
  })

  runtime.kv.store.set(KV_KEYS.draft, JSON.stringify(seed))

  const body = new URLSearchParams()
  body.set('intent', 'mode-json')
  body.set('sections-mode-current', 'structured')
  body.set('title', 'Unsaved Title')
  body.set('description', 'Unsaved Description')
  body.set('theme', 'bauhaus')

  const response = await request(runtime, 'http://example.com/admin/save', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  })

  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /name="sections-mode-current" value="json"/)
  assert.doesNotMatch(html, /Draft saved\./)

  const draft = readDraft(runtime)
  assert.equal(draft.title, 'Seed Draft')
  assert.equal(draft.theme, 'swiss')
})

test('json save and publish update public API and purge cache keys', async () => {
  const runtime = createRuntime()

  const publishedSeed = PortfolioSchema.parse({
    title: 'Old Published',
    description: 'Old published description',
    theme: 'swiss',
    sections: [
      {
        type: 'hero',
        heading: 'Old',
        subheading: 'Old',
      },
    ],
  })
  runtime.kv.store.set(KV_KEYS.published, JSON.stringify(publishedSeed))

  await request(runtime, 'http://example.com/')
  await request(runtime, 'http://example.com/api/portfolio')

  const saveResponse = await request(runtime, 'http://example.com/admin/save', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: jsonPortfolioBody('JSON Published Title'),
  })

  assert.equal(saveResponse.status, 200)

  const publishResponse = await request(runtime, 'http://example.com/admin/publish', {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
    },
  })

  assert.equal(publishResponse.status, 200)
  const publishHtml = await publishResponse.text()
  assert.match(publishHtml, /Published successfully\. Public cache purged\./)

  const deleteKeys = runtime.cache.deletes.join('\n')
  assert.match(deleteKeys, /GET:http:\/\/example\.com\//)
  assert.match(deleteKeys, /GET:http:\/\/example\.com\/api\/portfolio/)

  const apiResponse = await request(runtime, 'http://example.com/api/portfolio')
  assert.equal(apiResponse.status, 200)
  assert.equal(apiResponse.headers.get('Cache-Control'), 'public, max-age=0, s-maxage=3600')
  const apiJson = (await apiResponse.json()) as Portfolio
  assert.equal(apiJson.title, 'JSON Published Title')
  assert.equal(apiJson.theme, 'bauhaus')
})
