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
