import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, reactive, ref, watchEffect } from 'vue'
import { mount } from '@vue/test-utils'
import VDarkSwitch from '~/components/VDarkSwitch.vue'

const IconStub = {
  name: 'Icon',
  props: ['name', 'size'],
  template: '<div class="mock-icon" :data-name="name" :data-size="size"></div>',
}

describe('VDarkSwitch', () => {
  it('正常にマウントされる', () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('theme-toggleクラスが適用されている', () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    expect(wrapper.find('button').classes()).toContain('theme-toggle')
  })

  it('toggle-trackとtoggle-thumbの構造が正しい', () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    expect(wrapper.find('.toggle-track').exists()).toBe(true)
    expect(wrapper.find('.toggle-thumb').exists()).toBe(true)
    expect(wrapper.find('.toggle-thumb .mock-icon').exists()).toBe(true)
  })

  it('buttonにtitle属性が設定されている', () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    const button = wrapper.find('button')
    const title = button.attributes('title')

    // title はライトモードまたはダークモードへの切り替え文言のいずれか
    expect(
      title === 'ライトモードに切り替え' || title === 'ダークモードに切り替え',
    ).toBe(true)
  })

  it('Iconコンポーネントに適切なpropsが渡される', () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    const icon = wrapper.find('.mock-icon')
    expect(icon.attributes('data-size')).toBe('16')

    // アイコン名は太陽または月のいずれか
    const iconName = icon.attributes('data-name')
    expect(
      iconName === 'mdi:white-balance-sunny' ||
        iconName === 'mdi:moon-waning-crescent',
    ).toBe(true)
  })

  it('buttonがクリック可能である', async () => {
    const wrapper = mount(VDarkSwitch, {
      global: {
        stubs: {
          Icon: IconStub,
        },
      },
    })

    const button = wrapper.find('button')
    await button.trigger('click')

    expect(wrapper.exists()).toBe(true)
  })
})

describe('VDarkSwitch のテーマ切り替え', () => {
  const flags = globalThis as { __TEST_NUXT_CLIENT__?: boolean }

  function mountWithColorMode(value: 'light' | 'dark') {
    const colorMode = reactive({ value, preference: value })
    vi.stubGlobal('useColorMode', () => colorMode)
    vi.stubGlobal('ref', ref)
    vi.stubGlobal('computed', computed)
    vi.stubGlobal('watchEffect', watchEffect)
    flags.__TEST_NUXT_CLIENT__ = true
    const wrapper = mount(VDarkSwitch, {
      global: { stubs: { Icon: IconStub } },
    })
    return { wrapper, colorMode }
  }

  afterEach(() => {
    flags.__TEST_NUXT_CLIENT__ = undefined
    document.documentElement.classList.remove('dark-theme')
  })

  it('ライトモードではダークモードへの切り替えを示し、クリックで preference を dark にする', async () => {
    const { wrapper, colorMode } = mountWithColorMode('light')

    expect(wrapper.get('button').attributes('title')).toBe(
      'ダークモードに切り替え',
    )
    expect(wrapper.get('.mock-icon').attributes('data-name')).toBe(
      'mdi:white-balance-sunny',
    )
    expect(document.documentElement.classList.contains('dark-theme')).toBe(
      false,
    )

    await wrapper.get('button').trigger('click')

    expect(colorMode.preference).toBe('dark')
  })

  it('ダークモードではライトモードへの切り替えを示し、html に dark-theme を付け、クリックで preference を light にする', async () => {
    const { wrapper, colorMode } = mountWithColorMode('dark')

    expect(wrapper.get('button').attributes('title')).toBe(
      'ライトモードに切り替え',
    )
    expect(wrapper.get('.mock-icon').attributes('data-name')).toBe(
      'mdi:moon-waning-crescent',
    )
    expect(document.documentElement.classList.contains('dark-theme')).toBe(true)

    await wrapper.get('button').trigger('click')

    expect(colorMode.preference).toBe('light')
  })
})
