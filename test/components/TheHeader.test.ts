import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, ref, watchEffect } from 'vue'
import { mount } from '@vue/test-utils'
import TheHeader from '~/components/TheHeader.vue'

const IconStub = {
  name: 'Icon',
  props: ['name', 'size'],
  template: '<span class="mock-icon" :data-name="name"></span>',
}

function mountHeader() {
  return mount(TheHeader, {
    global: {
      stubs: {
        Icon: IconStub,
        NuxtLink: { template: '<a><slot /></a>' },
        VDarkSwitch: true,
      },
    },
  })
}

describe('TheHeader のモバイルメニューボタン', () => {
  beforeEach(() => {
    // test/setup.ts の疑似リアクティブなモックを、本物の Vue の実装で上書きする
    vi.stubGlobal('ref', ref)
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('watchEffect', watchEffect)
  })

  it('閉じた状態でメニューを開くラベルと aria-expanded=false を持つ', () => {
    const button = mountHeader().get('.mobile-menu-btn')

    expect(button.attributes('aria-label')).toBe('メニューを開く')
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('クリックで開くとラベルと aria-expanded が切り替わり、領域の id と関連付く', async () => {
    const wrapper = mountHeader()
    const button = wrapper.get('.mobile-menu-btn')

    await button.trigger('click')

    expect(button.attributes('aria-label')).toBe('メニューを閉じる')
    expect(button.attributes('aria-expanded')).toBe('true')
    const menu = wrapper.get('.mobile-menu')
    expect(menu.attributes('id')).toBe(button.attributes('aria-controls'))
  })

  it('もう一度クリックすると閉じた状態に戻る', async () => {
    const wrapper = mountHeader()
    const button = wrapper.get('.mobile-menu-btn')

    await button.trigger('click')
    await button.trigger('click')

    expect(button.attributes('aria-label')).toBe('メニューを開く')
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('.mobile-menu').exists()).toBe(false)
  })

  it('アイコンは支援技術から隠されている', () => {
    const icon = mountHeader().get('.mobile-menu-btn .mock-icon')

    expect(icon.attributes('aria-hidden')).toBe('true')
  })

  it('モバイルメニューのリンクを選ぶとメニューが閉じる', async () => {
    const wrapper = mountHeader()
    await wrapper.get('.mobile-menu-btn').trigger('click')

    await wrapper.get('.mobile-menu .mobile-link').trigger('click')

    expect(wrapper.find('.mobile-menu').exists()).toBe(false)
  })

  it('外部リンクは新しいタブで noopener 付きで開く', async () => {
    const wrapper = mountHeader()
    await wrapper.get('.mobile-menu-btn').trigger('click')

    const external = wrapper.get('.mobile-menu a[href^="https://"]')

    expect(external.attributes('target')).toBe('_blank')
    expect(external.attributes('rel')).toBe('noopener')
  })
})
