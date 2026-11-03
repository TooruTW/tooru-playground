function toNumber(value) {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  if (typeof num !== 'number' || Number.isNaN(num)) {
    throw new TypeError(`無法轉成數字：${JSON.stringify(value)}`)
  }
  return num
}

export function add(a, b) {
  return toNumber(a) + toNumber(b)
}

export function getGrade(score) {
  const num = toNumber(score)
  if (!Number.isInteger(num) || num < 0 || num > 100) {
    throw new RangeError(`分數必須是 0–100 的整數：${JSON.stringify(score)}`)
  }
  if (typeof score === 'string') {
    throw new TypeError(`分數不接受字串：${JSON.stringify(score)}`)
  }
  if (num < 60) return 'F'
  if (num < 80) return 'C'
  return 'A'
}
