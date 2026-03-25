import { Hono } from 'hono'
import { jsxRenderer } from 'hono/jsx-renderer'
import { requireBasicAuth } from './auth'
import { routes } from './routes'

export type WorkerBindings = {
  PORTFOLIO_KV: KVNamespace
  ADMIN_PASSWORD: string
}

type RuntimeCaches = {
  default: Cache
}

export type AppEnv = {
  Bindings: WorkerBindings & {
    caches: RuntimeCaches
  }
}

export const app = new Hono<AppEnv>()

app.use('*', jsxRenderer())

app.get('/', routes.publicHome)
app.get('/api/portfolio', routes.publicApi)

app.get('/admin', requireBasicAuth, routes.adminPage)
app.post('/admin/save', requireBasicAuth, routes.adminSave)
app.post('/admin/publish', requireBasicAuth, routes.adminPublish)

export default {
  fetch(request: Request, env: WorkerBindings, executionCtx: ExecutionContext): Response | Promise<Response> {
    return app.fetch(request, { ...env, caches }, executionCtx)
  },
}
