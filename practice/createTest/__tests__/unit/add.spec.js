import { describe, it, expect } from 'vitest'
import { add } from '@/composable/utils'

describe('add', () => {
  it('回傳兩個正數的和', () => {
    expect(add(1, 2)).toBe(3)
  })

  it('可以處理負數', () => {
    expect(add(-1, -2)).toBe(-3)
    expect(add(-1, 5)).toBe(4)
  })

  it('加 0 回傳原數', () => {
    expect(add(7, 0)).toBe(7)
  })

  it('可以處理小數', () => {
    expect(add(0.1, 0.2)).toBeCloseTo(0.3)
  })

  describe('字串輸入', () => {
    it('數字字串會轉成數字再相加', () => {
      expect(add('1', '2')).toBe(3)
      expect(add('1.5', 2)).toBe(3.5)
      expect(add(-1, '-2')).toBe(-3)
    })

    it('非數字字串會丟出 TypeError', () => {
      expect(() => add('abc', 1)).toThrow(TypeError)
      expect(() => add(1, '1a')).toThrow(TypeError)
    })

    it('空字串會丟出 TypeError', () => {
      expect(() => add('', 1)).toThrow(TypeError)
      expect(() => add(1, '   ')).toThrow(TypeError)
    })
  })
})
