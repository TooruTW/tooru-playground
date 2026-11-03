import { describe, it, expect } from 'vitest'
import { getGrade } from '@/composable/utils'

describe('getGrade', () => {
  describe('等級與邊界', () => {
    it('0–59 為 F', () => {
      expect(getGrade(0)).toBe('F')
      expect(getGrade(59)).toBe('F')
    })

    it('60–79 為 C', () => {
      expect(getGrade(60)).toBe('C')
      expect(getGrade(79)).toBe('C')
    })

    it('80–100 為 A', () => {
      expect(getGrade(80)).toBe('A')
      expect(getGrade(100)).toBe('A')
    })
  })

  describe('無效分數', () => {
    it('超出 0–100 範圍會丟出 RangeError', () => {
      expect(() => getGrade(-1)).toThrow(RangeError)
      expect(() => getGrade(101)).toThrow(RangeError)
    })

    it('非整數會丟出 RangeError', () => {
      expect(() => getGrade(59.5)).toThrow(RangeError)
      expect(() => getGrade(79.9)).toThrow(RangeError)
    })

    it('非數字會丟出 TypeError', () => {
      expect(() => getGrade(NaN)).toThrow(TypeError)
      expect(() => getGrade(null)).toThrow(TypeError)
    })
  })

  describe('字串輸入', () => {
    it('數字字串也會報錯', () => {
      expect(() => getGrade('60')).toThrow()
      expect(() => getGrade('100')).toThrow()
    })

    it('非數字字串會丟出 TypeError', () => {
      expect(() => getGrade('abc')).toThrow(TypeError)
      expect(() => getGrade('')).toThrow(TypeError)
    })

    it('小數字串會丟出 RangeError', () => {
      expect(() => getGrade('59.5')).toThrow(RangeError)
    })
  })
})
