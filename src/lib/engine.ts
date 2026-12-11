// 육아휴직 급여 계산 엔진 — 순수 함수만. 제도 수치는 전부 Rules(JSON)로 주입받는다.

export interface Tier {
  fromMonth: number
  toMonth: number | null
  rate: number
  cap: number
}

export interface Rules {
  year: number
  status: string
  updatedAt: string
  appliesTo: string
  note: string
  general: { floor: number; baseMonths: number; extendedMonths: number; tiers: Tier[] }
  sixPlusSix: {
    childAgeLimitMonths: number
    floor: number
    months: { month: number; rate: number; cap: number }[]
  }
  singleParent: { floor: number; tiers: Tier[] }
  reducedHours: {
    firstHours: number
    first: { rate: number; wageCap: number; wageFloor: number }
    rest: { rate: number; cap: number; floor: number }
    minHoursAfter: number
    maxHoursAfter: number
    maxMonths: number
    minDays: number
    requiredInsuredDays: number
  }
  application: { from: string; until: string; where: string }
  sources: { title: string; url: string }[]
}

export interface MonthRow {
  month: number // 휴직 n개월차 (1부터)
  rate: number
  cap: number
  floor: number
  raw: number // 상한·하한 적용 전: 통상임금 × 지급률
  pay: number // 실제 지급액
  capped: boolean // 상한에 걸려 깎였는지
  floored: boolean // 하한으로 올려 받았는지
  special: boolean // 6+6 특례 적용 달
}

export interface LeaveResult {
  rows: MonthRow[]
  total: number
  lostToCap: number // 상한이 없었다면 더 받았을 금액
}

const won = (n: number) => Math.floor(n)

function tierFor(tiers: Tier[], month: number): Tier {
  const t = tiers.find((x) => month >= x.fromMonth && (x.toMonth === null || month <= x.toMonth))
  if (!t) throw new Error(`no tier for month ${month}`)
  return t
}

function makeRow(month: number, wage: number, rate: number, cap: number, floor: number, special = false): MonthRow {
  const raw = won(wage * rate)
  const pay = Math.max(floor, Math.min(cap, raw))
  return { month, rate, cap, floor, raw, pay, capped: raw > cap, floored: raw < floor, special }
}

function summarize(rows: MonthRow[]): LeaveResult {
  const total = rows.reduce((s, r) => s + r.pay, 0)
  const lostToCap = rows.reduce((s, r) => s + (r.capped ? r.raw - r.cap : 0), 0)
  return { rows, total, lostToCap }
}

function clampMonths(months: number, max: number) {
  return Math.max(0, Math.min(Math.floor(months), max))
}

/** 일반 육아휴직. extended=true 면 최대 18개월(부모 모두 3개월 이상 사용·중증장애아동 부모 등). */
export function calcGeneral(rules: Rules, wage: number, months: number, extended = false): LeaveResult {
  const g = rules.general
  const n = clampMonths(months, extended ? g.extendedMonths : g.baseMonths)
  const rows: MonthRow[] = []
  for (let m = 1; m <= n; m++) {
    const t = tierFor(g.tiers, m)
    rows.push(makeRow(m, wage, t.rate, t.cap, g.floor))
  }
  return summarize(rows)
}

/** 한부모 육아휴직 — 한부모는 최대 18개월. */
export function calcSingleParent(rules: Rules, wage: number, months: number): LeaveResult {
  const sp = rules.singleParent
  const n = clampMonths(months, rules.general.extendedMonths)
  const rows: MonthRow[] = []
  for (let m = 1; m <= n; m++) {
    const t = tierFor(sp.tiers, m)
    rows.push(makeRow(m, wage, t.rate, t.cap, sp.floor))
  }
  return summarize(rows)
}

/**
 * 6+6 부모육아휴직제 — 한 사람 몫.
 * bothEligible=true(부모 모두 자녀 생후 18개월 내 사용)면 첫 6개월에 특례 상한, 7개월부터 일반 규칙.
 * 부모가 함께 쓰므로 기간은 최대 18개월(일반 규칙 연장 요건 충족).
 * 특례 상한은 부모가 '공통으로 사용한 기간'(= 짧은 쪽 개월 수, 최대 6개월)만큼만 적용된다.
 * specialMonths 로 그 개월 수를 받고, 넘는 달(6개월 이내라도)은 일반 규칙.
 */
export function calcSixPlusSix(rules: Rules, wage: number, months: number, bothEligible: boolean, specialMonths = 6): LeaveResult {
  if (!bothEligible) return calcGeneral(rules, wage, months, true)
  const s = rules.sixPlusSix
  const g = rules.general
  const n = clampMonths(months, g.extendedMonths)
  const rows: MonthRow[] = []
  for (let m = 1; m <= n; m++) {
    const sm = m <= specialMonths ? s.months.find((x) => x.month === m) : undefined
    if (sm) rows.push(makeRow(m, wage, sm.rate, sm.cap, s.floor, true))
    else {
      const t = tierFor(g.tiers, m)
      rows.push(makeRow(m, wage, t.rate, t.cap, g.floor))
    }
  }
  return summarize(rows)
}

export interface CoupleResult {
  a: LeaveResult
  b: LeaveResult
  total: number
  /** 같은 기간을 일반 규칙으로 썼을 때 부부 합계 */
  generalTotal: number
  /** 6+6 덕분에 더 받는 금액 */
  bonus: number
}

export function calcCouple(
  rules: Rules,
  a: { wage: number; months: number },
  b: { wage: number; months: number },
  bothEligible: boolean,
): CoupleResult {
  const shared = Math.min(a.months, b.months)
  const ra = calcSixPlusSix(rules, a.wage, a.months, bothEligible, shared)
  const rb = calcSixPlusSix(rules, b.wage, b.months, bothEligible, shared)
  const ga = calcGeneral(rules, a.wage, a.months, true)
  const gb = calcGeneral(rules, b.wage, b.months, true)
  const total = ra.total + rb.total
  const generalTotal = ga.total + gb.total
  return { a: ra, b: rb, total, generalTotal, bonus: total - generalTotal }
}

export interface ReducedResult {
  valid: boolean
  error?: string
  reduction: number // 줄인 주당 시간
  firstHours: number // 최초 10시간 구간에 해당하는 시간
  restHours: number
  firstBase: number // 상·하한 적용한 통상임금
  restBase: number // 80% 금액(상·하한 적용)
  firstPay: number
  restPay: number
  monthly: number
  months: number
  total: number
}

/** 육아기 근로시간 단축 급여 (월). */
export function calcReducedHours(
  rules: Rules,
  wage: number,
  hoursBefore: number,
  hoursAfter: number,
  months: number,
): ReducedResult {
  const r = rules.reducedHours
  const reduction = hoursBefore - hoursAfter
  const base: ReducedResult = {
    valid: false,
    reduction: Math.max(0, reduction),
    firstHours: 0,
    restHours: 0,
    firstBase: 0,
    restBase: 0,
    firstPay: 0,
    restPay: 0,
    monthly: 0,
    months: 0,
    total: 0,
  }
  if (!(hoursBefore > 0)) return { ...base, error: '단축 전 주 소정근로시간을 입력하세요.' }
  if (hoursAfter < r.minHoursAfter || hoursAfter > r.maxHoursAfter)
    return { ...base, error: `단축 후 근로시간은 주 ${r.minHoursAfter}~${r.maxHoursAfter}시간이어야 합니다.` }
  if (reduction <= 0) return { ...base, error: '단축 후 시간이 단축 전보다 적어야 합니다.' }

  const firstHours = Math.min(r.firstHours, reduction)
  const restHours = reduction - firstHours
  const firstBase = Math.min(r.first.wageCap, Math.max(r.first.wageFloor, wage)) * r.first.rate
  const restBase = Math.min(r.rest.cap, Math.max(r.rest.floor, won(wage * r.rest.rate)))
  const firstPay = won((firstBase * firstHours) / hoursBefore)
  const restPay = won((restBase * restHours) / hoursBefore)
  const monthly = firstPay + restPay
  const n = clampMonths(months, r.maxMonths)
  return {
    valid: true,
    reduction,
    firstHours,
    restHours,
    firstBase,
    restBase,
    firstPay,
    restPay,
    monthly,
    months: n,
    total: monthly * n,
  }
}

/** 휴직 시작 연·월(YYYY-MM) + n개월차 → "YYYY.MM" */
export function monthLabel(start: string, monthIndex: number): string {
  const m = /^(\d{4})-(\d{2})$/.exec(start)
  if (!m) return `${monthIndex}개월`
  const d = new Date(Number(m[1]), Number(m[2]) - 1 + monthIndex - 1, 1)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** 휴직 시작 연도로 기준 연도 선택 — 가진 규칙 연도 범위로 클램프. */
export function pickRuleYear(start: string, years: number[], fallback: number): number {
  const y = Number(start.slice(0, 4))
  if (!years.length || !Number.isFinite(y)) return fallback
  if (years.includes(y)) return y
  const sorted = [...years].sort((a, b) => a - b)
  return y < sorted[0] ? sorted[0] : sorted[sorted.length - 1]
}
