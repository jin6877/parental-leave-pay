// node --test tests/engine.test.ts  (Node 22.6+ 타입 스트리핑)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { calcGeneral, calcSixPlusSix, calcCouple, calcSingleParent, calcReducedHours, pickRuleYear, monthLabel } from '../src/lib/engine.ts'
import type { Rules } from '../src/lib/engine.ts'

const load = (y: number): Rules => JSON.parse(readFileSync(new URL(`../public/rules/${y}.json`, import.meta.url), 'utf8'))
const R26 = load(2026)
const R27 = load(2027)
const MAN = 10000

test('일반 12개월, 통상임금 300만 = 750+600+960 = 2,310만', () => {
  const r = calcGeneral(R26, 300 * MAN, 12)
  assert.equal(r.total, 2310 * MAN)
  assert.deepEqual(r.rows.map((x) => x.pay / MAN), [250, 250, 250, 200, 200, 200, 160, 160, 160, 160, 160, 160])
  assert.equal(r.lostToCap, (50 * 3 + 100 * 3 + 80 * 6) * MAN)
})

test('일반 — 12개월 초과는 연장 체크 없이 12개월로 잘림, 연장 시 18개월', () => {
  assert.equal(calcGeneral(R26, 300 * MAN, 18).rows.length, 12)
  assert.equal(calcGeneral(R26, 300 * MAN, 18, true).rows.length, 18)
})

test('일반 — 하한 70만 (통상임금 60만)', () => {
  const r = calcGeneral(R26, 60 * MAN, 12)
  assert.ok(r.rows.every((x) => x.pay === 70 * MAN && x.floored))
})

test('일반 — 통상임금 200만이면 1~6개월 200만, 7개월~ 160만 (80%)', () => {
  const r = calcGeneral(R26, 200 * MAN, 12)
  assert.equal(r.total, (200 * 6 + 160 * 6) * MAN)
  assert.equal(r.lostToCap, 0)
})

test('6+6 1인 최대 6개월 합 2,000만, 부부 4,000만', () => {
  const one = calcSixPlusSix(R26, 500 * MAN, 6, true)
  assert.equal(one.total, 2000 * MAN)
  assert.deepEqual(one.rows.map((x) => x.cap / MAN), [250, 250, 300, 350, 400, 450])
  const c = calcCouple(R26, { wage: 500 * MAN, months: 6 }, { wage: 600 * MAN, months: 6 }, true)
  assert.equal(c.total, 4000 * MAN)
  // 같은 6개월을 일반 규칙으로: (250*3+200*3)=1,350만 × 2 = 2,700만 → 6+6 덕분에 1,300만 더
  assert.equal(c.generalTotal, 2700 * MAN)
  assert.equal(c.bonus, 1300 * MAN)
})

test('6+6 — 통상임금이 상한보다 낮으면 통상임금만큼 (300만)', () => {
  const r = calcSixPlusSix(R26, 300 * MAN, 6, true)
  assert.deepEqual(r.rows.map((x) => x.pay / MAN), [250, 250, 300, 300, 300, 300])
})

test('6+6 — 7개월차부터 일반 80% 상한 160만', () => {
  const r = calcSixPlusSix(R26, 500 * MAN, 8, true)
  assert.equal(r.rows[6].pay, 160 * MAN)
  assert.equal(r.rows[6].special, false)
})

test('6+6 — 요건 미충족이면 일반 규칙', () => {
  assert.equal(calcSixPlusSix(R26, 500 * MAN, 6, false).total, 1350 * MAN)
})

test('한부모 — 300/200/160', () => {
  const r = calcSingleParent(R26, 400 * MAN, 12)
  assert.equal(r.total, (300 * 3 + 200 * 3 + 160 * 6) * MAN)
})

test('근로시간 단축 40h→25h, 통상임금 충분 = 62.5만 + 20만 = 82.5만', () => {
  const r = calcReducedHours(R26, 400 * MAN, 40, 25, 12)
  assert.ok(r.valid)
  assert.equal(r.firstPay, 625000)
  assert.equal(r.restPay, 200000)
  assert.equal(r.monthly, 825000)
  assert.equal(r.total, 825000 * 12)
})

test('근로시간 단축 — 10시간 이하 단축이면 첫 구간만 (40→32, 통상임금 200만)', () => {
  const r = calcReducedHours(R26, 200 * MAN, 40, 32, 1)
  assert.equal(r.firstPay, 400000)
  assert.equal(r.restPay, 0)
})

test('근로시간 단축 — 15~35시간 범위 밖은 오류', () => {
  assert.equal(calcReducedHours(R26, 300 * MAN, 40, 10, 1).valid, false)
  assert.equal(calcReducedHours(R26, 300 * MAN, 40, 38, 1).valid, false)
})

test('2027 = 2026 동일 결과', () => {
  assert.equal(calcGeneral(R27, 300 * MAN, 12).total, 2310 * MAN)
  assert.equal(calcSixPlusSix(R27, 500 * MAN, 6, true).total, 2000 * MAN)
})

test('기준 연도 자동 선택·월 라벨', () => {
  assert.equal(pickRuleYear('2027-03', [2026, 2027], 2026), 2027)
  assert.equal(pickRuleYear('2025-11', [2026, 2027], 2026), 2026)
  assert.equal(pickRuleYear('2029-01', [2026, 2027], 2026), 2027)
  assert.equal(monthLabel('2026-11', 3), '2027.01')
})

test('6+6 특례는 공통 사용 기간(짧은 쪽)만큼만 적용', () => {
  const c = calcCouple(R26, { wage: 500 * MAN, months: 6 }, { wage: 500 * MAN, months: 2 }, true)
  // A: 1~2개월 특례 250·250, 3개월 일반 250, 4~6개월 일반 200 → 500+250+600 = 1,350만
  assert.equal(c.a.total, 1350 * MAN)
  // B: 2개월 특례 250·250 = 500만
  assert.equal(c.b.total, 500 * MAN)
  assert.equal(c.a.rows.filter((r) => r.special).length, 2)
})
