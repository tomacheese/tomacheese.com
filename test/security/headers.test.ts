import { beforeAll, describe, expect, it, vi } from 'vitest'

interface MetaEntry {
  name?: string
  'http-equiv'?: string
  content?: string
}

interface LoadedConfig {
  app: { head: { meta: MetaEntry[] } }
  nitro: { routeRules?: unknown }
}

describe('セキュリティ設定 (meta による補完)', () => {
  let config: LoadedConfig
  let csp: string

  beforeAll(async () => {
    // defineNuxtConfig は Nuxt のグローバルなので、渡された設定をそのまま返すスタブで読み込む
    vi.stubGlobal('defineNuxtConfig', (c: unknown) => c)
    config = (await import('../../nuxt.config')).default as LoadedConfig
    csp =
      config.app.head.meta.find((m) => m['http-equiv'] === 'Content-Security-Policy')
        ?.content ?? ''
  })

  it('CSP が meta タグとして定義されている', () => {
    expect(csp).not.toBe('')
    expect(csp).toContain("default-src 'self'")
  })

  it('CSP が必要な外部オリジン (Google Fonts) を許可している', () => {
    expect(csp).toContain('fonts.googleapis.com')
    expect(csp).toContain('fonts.gstatic.com')
    expect(csp).toContain('data:')
  })

  it('CSP が about ページの外部画像と Iconify API を許可している', () => {
    expect(csp).toMatch(/img-src [^;]*https:\/\/images\.microcms-assets\.io/)
    expect(csp).toMatch(/connect-src [^;]*https:\/\/api\.iconify\.design/)
  })

  it("CSP は 'unsafe-eval' を含まず、Nuxt の payload 用に script-src の 'unsafe-inline' を許可する", () => {
    expect(csp).not.toContain("'unsafe-eval'")
    expect(csp).toMatch(/script-src [^;]*'unsafe-inline'/)
  })

  it('meta では無効な frame-ancestors と、廃止した Google Analytics の許可を含まない', () => {
    expect(csp).not.toContain('frame-ancestors')
    expect(csp).not.toContain('googletagmanager')
    expect(csp).not.toContain('google-analytics')
  })

  it('Referrer-Policy が meta で設定されている', () => {
    const referrer = config.app.head.meta.find((m) => m.name === 'referrer')
    expect(referrer?.content).toBe('strict-origin-when-cross-origin')
  })

  it('静的配備では効かない routeRules のヘッダー設定を持たない', () => {
    expect(config.nitro.routeRules).toBeUndefined()
  })
})
