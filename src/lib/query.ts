// 상태는 쿼리 파라미터에만 둔다 (라우팅 없음 — 어느 서브패스에서도 동작).
export type Tab = 'general' | 'six' | 'single' | 'reduced'
export const TABS: Tab[] = ['general', 'six', 'single', 'reduced']

export interface AppState {
  tab: Tab
  start: string // YYYY-MM
  year: number | null // null = 시작월로 자동
  w: number
  m: number
  ext: boolean
  w2: number
  m2: number
  both: boolean
  hb: number
  ha: number
  rm: number
}

function thisMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const DEFAULTS: AppState = {
  tab: 'general',
  start: thisMonth(),
  year: null,
  w: 3_000_000,
  m: 12,
  ext: false,
  w2: 3_500_000,
  m2: 6,
  both: true,
  hb: 40,
  ha: 25,
  rm: 12,
}

const num = (v: string | null, d: number, min: number, max: number) => {
  const n = Number(v)
  return v !== null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d
}
const bool = (v: string | null, d: boolean) => (v === null ? d : v === '1')

export function readState(): AppState {
  const p = new URLSearchParams(window.location.search)
  const tab = p.get('tab') as Tab
  const start = p.get('start')
  const y = p.get('y')
  return {
    tab: TABS.includes(tab) ? tab : DEFAULTS.tab,
    start: start && /^\d{4}-\d{2}$/.test(start) ? start : DEFAULTS.start,
    year: y && /^\d{4}$/.test(y) ? Number(y) : null,
    w: num(p.get('w'), DEFAULTS.w, 0, 100_000_000),
    m: num(p.get('m'), DEFAULTS.m, 1, 18),
    ext: bool(p.get('ext'), DEFAULTS.ext),
    w2: num(p.get('w2'), DEFAULTS.w2, 0, 100_000_000),
    m2: num(p.get('m2'), DEFAULTS.m2, 0, 18),
    both: bool(p.get('both'), DEFAULTS.both),
    hb: num(p.get('hb'), DEFAULTS.hb, 1, 60),
    ha: num(p.get('ha'), DEFAULTS.ha, 0, 60),
    rm: num(p.get('rm'), DEFAULTS.rm, 1, 36),
  }
}

export function writeState(s: AppState) {
  const p = new URLSearchParams()
  p.set('tab', s.tab)
  p.set('start', s.start)
  if (s.year !== null) p.set('y', String(s.year))
  if (s.tab === 'general' || s.tab === 'single') {
    p.set('w', String(s.w))
    p.set('m', String(s.m))
    if (s.tab === 'general' && s.ext) p.set('ext', '1')
  } else if (s.tab === 'six') {
    p.set('w', String(s.w))
    p.set('m', String(s.m))
    p.set('w2', String(s.w2))
    p.set('m2', String(s.m2))
    p.set('both', s.both ? '1' : '0')
  } else {
    p.set('w', String(s.w))
    p.set('hb', String(s.hb))
    p.set('ha', String(s.ha))
    p.set('rm', String(s.rm))
  }
  const url = `${window.location.pathname}?${p.toString()}`
  window.history.replaceState(null, '', url)
}
