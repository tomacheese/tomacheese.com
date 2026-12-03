import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Suspense, computed, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import DevicesPage from '~/pages/devices.vue'

const devices = {
  title: 'デバイス一覧',
  overview: {
    title: '概要',
    history: [{ date: '2024-01', description: '購入' }],
  },
  devices: {
    mainPc: { title: 'メインPC' },
    notebookPc: { title: 'ノートPC' },
  },
}

const fetchApi = vi.fn()
const useSeoMeta = vi.fn()

/** 非同期 setup を持つページを Suspense 経由でマウントする */
function mountPage(onError?: (error: unknown) => void) {
  return mount(
    { render: () => h(Suspense, null, { default: () => h(DevicesPage) }) },
    {
      global: {
        stubs: {
          DeviceSection: {
            props: ['device', 'deviceType'],
            template:
              '<section class="device-section" :data-type="deviceType">{{ device.title }}</section>',
          },
          TheSidebar: { template: '<div class="sidebar"></div>' },
        },
        config: { errorHandler: onError },
      },
    },
  )
}

describe('pages/devices.vue', () => {
  beforeEach(() => {
    fetchApi.mockReset()
    useSeoMeta.mockReset()
    vi.stubGlobal('ref', ref)
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('$fetch', fetchApi)
    vi.stubGlobal('useSeoMeta', useSeoMeta)
    vi.stubGlobal(
      'useLazyAsyncData',
      async (_key: string, handler: () => Promise<unknown>) => {
        const result = await handler()
        return { data: ref(result), error: ref(null) }
      },
    )
    vi.stubGlobal(
      'createError',
      (error: { statusCode: number; statusMessage: string }) =>
        Object.assign(new Error(error.statusMessage), {
          statusCode: error.statusCode,
        }),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('/api/devices のデータからタイトル・概要・デバイスを表示する', async () => {
    fetchApi.mockResolvedValue(devices)

    const wrapper = mountPage()
    await flushPromises()

    expect(fetchApi).toHaveBeenCalledWith('/api/devices')
    expect(wrapper.get('h1').text()).toBe('デバイス一覧')
    expect(wrapper.get('h2').text()).toBe('概要')
    expect(wrapper.get('li').text()).toBe('購入: 2024-01')
    const sections = wrapper.findAll('.device-section')
    expect(sections.map((s) => s.attributes('data-type'))).toEqual([
      'mainPc',
      'notebookPc',
    ])
    expect(wrapper.find('.sidebar').exists()).toBe(true)
  })

  it('定義されているすべてのデバイスセクションを表示する', async () => {
    const keys = [
      'mainPc',
      'notebookPc',
      'subPcBanana',
      'subPcChoco',
      'homeServer',
      'raspberryPiOrange',
      'raspberryPiTomaPi',
      'vpsComet',
      'vpsOther',
      'mobileDevices',
      'smartWatches',
      'otherDevices',
    ]
    fetchApi.mockResolvedValue({
      title: 'デバイス一覧',
      devices: Object.fromEntries(keys.map((key) => [key, { title: key }])),
    })

    const wrapper = mountPage()
    await flushPromises()

    const rendered = wrapper
      .findAll('.device-section')
      .map((s) => s.attributes('data-type'))
    expect(rendered).toHaveLength(keys.length)
    expect([...rendered].sort()).toEqual([...keys].sort())
    expect(wrapper.find('li').exists()).toBe(false)
  })

  it('デバイスと概要が無ければ該当セクションを表示しない', async () => {
    fetchApi.mockResolvedValue({ title: 'デバイス一覧' })

    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe('デバイス一覧')
    expect(wrapper.find('h2').exists()).toBe(false)
    expect(wrapper.find('.device-section').exists()).toBe(false)
  })

  it('SEO のタイトルにはサイト名の suffix を付けない', async () => {
    fetchApi.mockResolvedValue(devices)

    mountPage()
    await flushPromises()

    expect(useSeoMeta).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'デバイス一覧',
        ogTitle: 'デバイス一覧',
      }),
    )
  })

  it('データ取得に失敗したら 404 エラーを投げる', async () => {
    fetchApi.mockRejectedValue(new Error('network'))
    const onError = vi.fn()

    mountPage(onError)
    await flushPromises()

    expect(onError).toHaveBeenCalledTimes(1)
    const thrown = onError.mock.calls[0][0] as Error & { statusCode: number }
    expect(thrown.message).toBe('Devices data not found')
    expect(thrown.statusCode).toBe(404)
  })
})
