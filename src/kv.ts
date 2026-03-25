import { KV_KEYS } from './constants'
import { PortfolioSchema, type Portfolio } from './types'

const parsePortfolio = (value: string | null): Portfolio | null => {
  if (!value) {
    return null
  }

  try {
    const parsed = JSON.parse(value)
    const result = PortfolioSchema.safeParse(parsed)
    return result.success ? result.data : null
  } catch {
    return null
  }
}

export const createPortfolioKv = (kv: KVNamespace) => ({
  async getPublished(): Promise<Portfolio | null> {
    const value = await kv.get(KV_KEYS.published)
    return parsePortfolio(value)
  },

  async getDraft(): Promise<Portfolio | null> {
    const value = await kv.get(KV_KEYS.draft)
    return parsePortfolio(value)
  },

  async saveDraft(portfolio: Portfolio): Promise<void> {
    await kv.put(KV_KEYS.draft, JSON.stringify(portfolio))
  },

  async publishDraft(): Promise<Portfolio | null> {
    const draft = await kv.get(KV_KEYS.draft)
    const parsedDraft = parsePortfolio(draft)

    if (!parsedDraft) {
      return null
    }

    await kv.put(KV_KEYS.published, JSON.stringify(parsedDraft))
    return parsedDraft
  },
})
