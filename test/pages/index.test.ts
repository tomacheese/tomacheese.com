import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, onMounted, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import IndexPage from '~/pages/index.vue'
import type { DetailItem, TimelineItem } from '~/types/content'

const details: DetailItem[] = [{ id: 'd1', icon: 'mdi:home', text: '詳細' }]
const timelines: TimelineItem[] = [
  { icon: 'mdi:star', date: '2024-01-01', text: '出来事' },
]

const fetchWithErrorHandling = vi.fn()
const useSeoMeta = vi.fn()

/** onload を非同期で呼び、指定した高さを報告する Image のスタブ */
function stubImage(height: number) {
  class FakeImage {
    height = height
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_value: string) {
      queueMicrotask(() => this.onload?.())
    }
  }
  vi.stubGlobal('Image', FakeImage)
}

function mountPage() {
  return mount(IndexPage, {
    global: {
      stubs: {
        TopAbout: {
          props: ['details', 'timelines'],
          template:
            '<div class="top-about" :data-details="details.length" :data-timelines="timelines.length"></div>',
        },
        ErrorMessage: { template: '<div class="error-message"></div>' },
      },
    },
  })
}

describe('pages/index.vue', () => {
  beforeEach(() => {
    fetchWithErrorHandling.mockReset()
    useSeoMeta.mockReset()
    // test/setup.ts の疑似リアクティブなモックを、本物の Vue の実装で上書きする
    vi.stubGlobal('ref', ref)
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('onMounted', onMounted)
    vi.stubGlobal('useApi', () => ({ fetchWithErrorHandling }))
    vi.stubGlobal('useSeoMeta', useSeoMeta)
    stubImage(2)
  })

  it('タイトルを設定し、見出しを表示する', () => {
    fetchWithErrorHandling.mockResolvedValue(null)

    const wrapper = mountPage()

    expect(useSeoMeta).toHaveBeenCalledWith({ title: 'トップページ' })
    expect(wrapper.get('h1').text()).toBe('Tomachi Site')
  })

  it('両方のデータを取得できたら TopAbout に渡す', async () => {
    fetchWithErrorHandling.mockImplementation((url: string) =>
      Promise.resolve(url === '/top-details.json' ? details : timelines),
    )

    const wrapper = mountPage()
    await flushPromises()

    const about = wrapper.get('.top-about')
    expect(about.attributes('data-details')).toBe('1')
    expect(about.attributes('data-timelines')).toBe('1')
    expect(wrapper.find('.error-message').exists()).toBe(false)
  })

  it('片方だけ失敗した場合は、取得できたデータを表示しエラーにしない', async () => {
    fetchWithErrorHandling.mockImplementation((url: string) =>
      Promise.resolve(url === '/top-details.json' ? details : null),
    )

    const wrapper = mountPage()
    await flushPromises()

    const about = wrapper.get('.top-about')
    expect(about.attributes('data-details')).toBe('1')
    expect(about.attributes('data-timelines')).toBe('0')
    expect(wrapper.find('.error-message').exists()).toBe(false)
  })

  it('両方とも取得できなかったらエラーメッセージを表示する', async () => {
    fetchWithErrorHandling.mockResolvedValue(null)

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('.error-message').exists()).toBe(true)
    expect(wrapper.find('.top-about').exists()).toBe(false)
  })

  it('両方の取得が reject してもエラーメッセージを表示する', async () => {
    fetchWithErrorHandling.mockRejectedValue(new Error('network'))

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.find('.error-message').exists()).toBe(true)
  })

  it('WebP に対応していれば webp の背景画像を使う', async () => {
    stubImage(2)
    fetchWithErrorHandling.mockResolvedValue(null)

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('.hero__content').attributes('style')).toContain(
      '/images/top.webp',
    )
  })

  it('WebP に対応していなければ jpg の背景画像を使う', async () => {
    stubImage(0)
    fetchWithErrorHandling.mockResolvedValue(null)

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('.hero__content').attributes('style')).toContain(
      '/images/top.jpg',
    )
  })
})
