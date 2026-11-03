import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GreetingCard from '@/components/GreetingCard.vue'

describe('GreetingCard', () => {
  it('未傳 name 時顯示預設的訪客', () => {
    const wrapper = mount(GreetingCard)
    expect(wrapper.text()).toContain('你好，訪客')
  })

  it('傳入 name 時顯示該名字', () => {
    const wrapper = mount(GreetingCard, { props: { name: '小明' } })
    expect(wrapper.text()).toContain('你好，小明')
  })

  it('更新 name prop 後畫面跟著改變', async () => {
    const wrapper = mount(GreetingCard, { props: { name: '小明' } })
    await wrapper.setProps({ name: '小華' })
    expect(wrapper.text()).toContain('你好，小華')
    expect(wrapper.text()).not.toContain('小明')
  })
})
