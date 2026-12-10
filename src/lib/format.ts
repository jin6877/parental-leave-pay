export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`

/** 23,100,000 → "2,310만 원", 825,000 → "82만 5,000원" */
export function man(n: number): string {
  const v = Math.round(n)
  const m = Math.floor(v / 10000)
  const r = v % 10000
  if (m === 0) return `${r.toLocaleString('ko-KR')}원`
  if (r === 0) return `${m.toLocaleString('ko-KR')}만 원`
  return `${m.toLocaleString('ko-KR')}만 ${r.toLocaleString('ko-KR')}원`
}

/** 차트 눈금용 짧은 표기: 2,500,000 → "250", 825,000 → "82.5" */
export function manShort(n: number): string {
  const v = n / 10000
  return Number.isInteger(v) ? v.toLocaleString('ko-KR') : (Math.round(v * 10) / 10).toLocaleString('ko-KR')
}

export const pct = (r: number) => `${Math.round(r * 100)}%`
