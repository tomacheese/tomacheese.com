import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { logger } from '~/utils/logger'

const flags = globalThis as { __TEST_NUXT_DEV__?: boolean }

describe('logger', () => {
  let log: MockInstance
  let warn: MockInstance
  let error: MockInstance

  beforeEach(() => {
    log = vi.spyOn(globalThis.console, 'log').mockImplementation(() => {})
    warn = vi.spyOn(globalThis.console, 'warn').mockImplementation(() => {})
    error = vi.spyOn(globalThis.console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    flags.__TEST_NUXT_DEV__ = undefined
    vi.restoreAllMocks()
  })

  describe('error', () => {
    it('追加データなしでメッセージだけを出力する', () => {
      logger.error('failed')

      expect(error).toHaveBeenCalledTimes(1)
      expect(error).toHaveBeenCalledWith('[ERROR] failed')
    })

    it('追加データがあればメッセージと一緒に出力する', () => {
      const cause = new Error('boom')

      logger.error('failed', cause)

      expect(error).toHaveBeenCalledWith('[ERROR] failed', cause)
    })

    it('falsy な追加データ (0) も省略しない', () => {
      logger.error('failed', 0)

      expect(error).toHaveBeenCalledWith('[ERROR] failed', 0)
    })
  })

  describe('開発環境以外', () => {
    it('info と warn は何も出力しない', () => {
      logger.info('hello', { a: 1 })
      logger.warn('careful')

      expect(log).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
    })
  })

  describe('開発環境', () => {
    beforeEach(() => {
      flags.__TEST_NUXT_DEV__ = true
    })

    it('info は追加データなしでメッセージだけを出力する', () => {
      logger.info('hello')

      expect(log).toHaveBeenCalledWith('[INFO] hello')
    })

    it('info は追加データがあればメッセージと一緒に出力する', () => {
      logger.info('hello', { a: 1 })

      expect(log).toHaveBeenCalledWith('[INFO] hello', { a: 1 })
    })

    it('warn は追加データなしでメッセージだけを出力する', () => {
      logger.warn('careful')

      expect(warn).toHaveBeenCalledWith('[WARN] careful')
    })

    it('warn は追加データがあればメッセージと一緒に出力する', () => {
      logger.warn('careful', 'detail')

      expect(warn).toHaveBeenCalledWith('[WARN] careful', 'detail')
    })
  })
})
