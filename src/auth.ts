import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from './index'

const REALM = 'Portfolio Admin'

type TimingSafeSubtle = SubtleCrypto & {
  timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean
}

const toBuffer = (value: string): ArrayBuffer => {
  const encoded = new TextEncoder().encode(value)
  const buffer = new ArrayBuffer(encoded.byteLength)
  new Uint8Array(buffer).set(encoded)
  return buffer
}

const sha256 = async (value: string): Promise<ArrayBuffer> => {
  return crypto.subtle.digest('SHA-256', toBuffer(value))
}

const passwordMatches = async (actual: string, expected: string): Promise<boolean> => {
  const [actualHash, expectedHash] = await Promise.all([sha256(actual), sha256(expected)])
  return (crypto.subtle as TimingSafeSubtle).timingSafeEqual(actualHash, expectedHash)
}

const unauthorizedResponse = (): Response => {
  return new Response('Unauthorized', {
    status: 401,
    headers: {
      'WWW-Authenticate': `Basic realm="${REALM}"`,
    },
  })
}

export const requireBasicAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const authorization = c.req.header('Authorization')

  if (!authorization || !authorization.startsWith('Basic ')) {
    return unauthorizedResponse()
  }

  const encodedCredentials = authorization.slice(6).trim()
  let decodedCredentials = ''

  try {
    decodedCredentials = atob(encodedCredentials)
  } catch {
    return unauthorizedResponse()
  }

  const delimiter = decodedCredentials.indexOf(':')
  if (delimiter < 0) {
    return unauthorizedResponse()
  }

  const password = decodedCredentials.slice(delimiter + 1)
  const isValid = await passwordMatches(password, c.env.ADMIN_PASSWORD)

  if (!isValid) {
    return unauthorizedResponse()
  }

  await next()
}
