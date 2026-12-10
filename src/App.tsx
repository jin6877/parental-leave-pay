import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { calcCouple, calcGeneral, calcReducedHours, calcSingleParent, pickRuleYear, type LeaveResult, type Rules } from './lib/engine'
import { man, won } from './lib/format'
import { readState, TABS, writeState, type AppState, type Tab } from './lib/query'
import { Check, HoursField, MonthsField, Row, WageField } from './components/Fields'
import { HeightChart, Legend } from './components/HeightChart'
import { MonthTable } from './components/MonthTable'
import { ReducedDiagram } from './components/ReducedDiagram'

const TAB_LABEL: Record<Tab, string> = {
  general: '일반 육아휴직',
  six: '6+6 부모 함께',
  single: '한부모',
  reduced: '근로시간 단축',
}

// 규칙 JSON 은 문서 기준 상대경로로 읽는다 → 어느 서브패스에 올려도 동작
const ruleCache = new Map<number, Promise<Rules>>()
function loadRules(year: number) {
  if (!ruleCache.has(year)) ruleCache.set(year, fetch(`./rules/${year}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))))
  return ruleCache.get(year)!
}

export default function App() {
  const [s, setS] = useState<AppState>(readState)
  const set = (patch: Partial<AppState>) => setS((p) => ({ ...p, ...patch }))
  const [index, setIndex] = useState<{ years: number[]; default: number } | null>(null)
  const [rules, setRules] = useState<Rules | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => writeState(s), [s])
  useEffect(() => {
    fetch('./rules/index.json')
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => setLoadError(true))
  }, [])

  const autoYear = index ? pickRuleYear(s.start, index.years, index.default) : null
  const year = s.year !== null && index?.years.includes(s.year) ? s.year : autoYear

  useEffect(() => {
    if (year === null) return
    let alive = true
    loadRules(year)
      .then((r) => alive && setRules(r))
      .catch(() => alive && setLoadError(true))
    return () => {
      alive = false
    }
  }, [year])

  return (
    <main className="mx-auto max-w-[1120px] px-5 pt-8 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h1 className="m-0 text-[clamp(2rem,5.2vw,3.4rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">육아휴직 급여 계산기</h1>
          <p className="mt-3 mb-0 max-w-[34rem] text-[16px] leading-relaxed text-lead">월 통상임금을 넣으면 휴직하는 달마다 얼마를 받고, 상한 때문에 얼마가 깎이는지 보여줍니다.</p>
        </div>
        <div className="flex flex-wrap gap-4 bg-sheet p-4 outline-2 outline-graphite">
          <label className="grid gap-1 text-[13px] font-semibold">
            휴직 시작 월
            <input type="month" value={s.start} min="2025-01" max="2030-12" onChange={(e) => e.target.value && set({ start: e.target.value })} className="border-0 border-b-2 border-graphite bg-transparent py-1 text-[16px] font-bold" />
          </label>
          <label className="grid gap-1 text-[13px] font-semibold">
            기준 연도
            <select value={s.year ?? 'auto'} onChange={(e) => set({ year: e.target.value === 'auto' ? null : Number(e.target.value) })} className="border-0 border-b-2 border-graphite bg-transparent py-1 text-[16px] font-bold">
              <option value="auto">자동{autoYear ? ` (${autoYear})` : ''}</option>
              {index?.years.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <Tabs tab={s.tab} onChange={(tab) => set({ tab })} />

      {loadError && <p className="mt-6 font-semibold text-crayon-ink">제도 기준표를 불러오지 못했습니다. 새로고침해 주세요.</p>}
      {rules && (
        <div id={`panel-${s.tab}`} role="tabpanel" aria-labelledby={`tab-${s.tab}`}>
          {s.tab === 'general' && <GeneralPanel s={s} set={set} rules={rules} />}
          {s.tab === 'six' && <SixPanel s={s} set={set} rules={rules} />}
          {s.tab === 'single' && <SinglePanel s={s} set={set} rules={rules} />}
          {s.tab === 'reduced' && <ReducedPanel s={s} set={set} rules={rules} />}
          <p className="mt-10 mb-0 border-l-4 border-crayon pl-4 text-[14px] leading-relaxed text-lead">
            {rules.year}년 기준({rules.note}) 모의 계산입니다. 실제 지급액은 고용보험 가입 이력, 휴직 시작일(일할 계산), 회사에서 받은 금품 등에 따라 달라지니 고용24 또는 고용센터에서 확인하세요. 신청은 휴직 시작 1개월 후부터 종료 후 12개월 이내입니다.
          </p>
        </div>
      )}
    </main>
  )
}

function Tabs({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const next = (i + d + TABS.length) % TABS.length
    onChange(TABS[next])
    refs.current[next]?.focus()
  }
  return (
    <div role="tablist" aria-label="계산 종류" className="mt-9 grid grid-cols-2 border-2 border-graphite sm:grid-cols-4">
      {TABS.map((t, i) => {
        const on = t === tab
        return (
          <button
            key={t}
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`tab-${t}`}
            role="tab"
            aria-selected={on}
            aria-controls={`panel-${t}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t)}
            onKeyDown={(e) => onKey(e, i)}
            className={`px-3 py-3.5 text-[15px] font-bold sm:text-base ${i % 2 ? 'border-l-2' : ''} ${i > 0 ? 'sm:border-l-2' : ''} ${i >= 2 ? 'border-t-2 sm:border-t-0' : ''} border-graphite ${on ? 'bg-graphite text-paper' : 'bg-sheet hover:bg-paper'}`}
          >
            {TAB_LABEL[t]}
          </button>
        )
      })}
    </div>
  )
}

type PanelProps = { s: AppState; set: (p: Partial<AppState>) => void; rules: Rules }

/** 입력지(왼쪽) + 결과(오른쪽) 2단 */
function Split({ inputs, result }: { inputs: ReactNode; result: ReactNode }) {
  return (
    <div className="mt-0 grid border-x-2 border-b-2 border-graphite bg-sheet lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="px-5 pb-4 sm:px-7">{inputs}</div>
      <div className="border-t-2 border-graphite px-5 py-7 sm:px-7 lg:border-t-0 lg:border-l-2">{result}</div>
    </div>
  )
}

function Total({ label, value, children }: { label: string; value: number; children?: ReactNode }) {
  return (
    <div aria-live="polite">
      <p className="m-0 text-[15px] font-semibold">{label}</p>
      <p className="m-0 mt-1 text-[clamp(2.4rem,6vw,3.6rem)] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{man(value)}</p>
      <p className="m-0 mt-2 text-[14px] tabular-nums text-lead">{won(value)}</p>
      {children}
    </div>
  )
}

function Insight({ children }: { children: ReactNode }) {
  return <p className="m-0 mt-5 border-t border-grid pt-4 text-[15px] leading-relaxed">{children}</p>
}

function leaveInsight(r: LeaveResult, floor: number) {
  const floored = r.rows.filter((x) => x.floored).length
  if (r.lostToCap > 0)
    return (
      <>
        상한이 없었다면 {man(r.total + r.lostToCap)}이었을 금액을, 상한 때문에 <strong className="text-crayon-ink">{man(r.lostToCap)}</strong> 덜 받습니다.
      </>
    )
  if (floored > 0) return <>통상임금이 낮아 {floored}개월은 하한 {man(floor)}을 받습니다.</>
  return <>통상임금이 상한보다 낮아 상한에 깎이는 달이 없습니다.</>
}

function ChartBlock({ children, legend }: { children: ReactNode; legend: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="m-0 text-xl font-extrabold tracking-[-0.02em]">달마다 받는 돈</h2>
        {legend}
      </div>
      {children}
    </section>
  )
}

function GeneralPanel({ s, set, rules }: PanelProps) {
  const g = rules.general
  const max = s.ext ? g.extendedMonths : g.baseMonths
  const r = useMemo(() => calcGeneral(rules, s.w, s.m, s.ext), [rules, s.w, s.m, s.ext])
  return (
    <>
      <Split
        inputs={
          <>
            <WageField label="월 통상임금" value={s.w} onChange={(w) => set({ w })} />
            <MonthsField label="휴직 기간" value={s.m} max={max} onChange={(m) => set({ m })} hint={`기본 최대 ${g.baseMonths}개월`} />
            <Check checked={s.ext} onChange={(ext) => set({ ext, m: ext ? s.m : Math.min(s.m, g.baseMonths) })}>
              최대 {g.extendedMonths}개월로 늘리기. 부모가 모두 각각 3개월 이상 휴직하거나 중증장애아동의 부모인 경우. 늘어난 기간은 80%·상한 {man(g.tiers[g.tiers.length - 1].cap)} 구간입니다.
            </Check>
          </>
        }
        result={
          <Total label={`${r.rows.length}개월 동안 받는 돈`} value={r.total}>
            <Insight>{leaveInsight(r, g.floor)}</Insight>
          </Total>
        }
      />
      <ChartBlock legend={<Legend />}>
        <HeightChart rows={r.rows} start={s.start} caption={`일반 육아휴직 ${r.rows.length}개월 월별 급여`} />
      </ChartBlock>
      <div className="mt-10">
        <MonthTable result={r} start={s.start} title="월별 지급표" />
      </div>
    </>
  )
}

function SinglePanel({ s, set, rules }: PanelProps) {
  const max = rules.general.extendedMonths
  const r = useMemo(() => calcSingleParent(rules, s.w, s.m), [rules, s.w, s.m])
  const general = useMemo(() => calcGeneral(rules, s.w, s.m, true), [rules, s.w, s.m])
  const diff = r.total - general.total
  return (
    <>
      <Split
        inputs={
          <>
            <WageField label="월 통상임금" value={s.w} onChange={(w) => set({ w })} />
            <MonthsField label="휴직 기간" value={s.m} max={max} onChange={(m) => set({ m })} hint={`한부모는 최대 ${max}개월`} />
            <Row label="첫 3개월 상한">
              <p className="m-0 pt-2 text-[15px] leading-relaxed">
                월 {man(rules.singleParent.tiers[0].cap)} (일반 {man(rules.general.tiers[0].cap)}). 한부모 해당 여부와 서류는 고용24에서 최종 확인하세요.
              </p>
            </Row>
          </>
        }
        result={
          <Total label={`${r.rows.length}개월 동안 받는 돈`} value={r.total}>
            <Insight>
              {diff > 0 ? (
                <>
                  일반 육아휴직보다 <strong>{man(diff)}</strong> 더 받습니다. {r.lostToCap > 0 && <>그래도 상한 때문에 {man(r.lostToCap)}은 덜 받습니다.</>}
                </>
              ) : (
                leaveInsight(r, rules.singleParent.floor)
              )}
            </Insight>
          </Total>
        }
      />
      <ChartBlock legend={<Legend />}>
        <HeightChart rows={r.rows} start={s.start} caption={`한부모 육아휴직 ${r.rows.length}개월 월별 급여`} />
      </ChartBlock>
      <div className="mt-10">
        <MonthTable result={r} start={s.start} title="월별 지급표" />
      </div>
    </>
  )
}

function SixPanel({ s, set, rules }: PanelProps) {
  const max = rules.general.extendedMonths
  const bothOn = s.both && s.m2 > 0
  const c = useMemo(() => calcCouple(rules, { wage: s.w, months: s.m }, { wage: s.w2, months: s.m2 }, bothOn), [rules, s.w, s.m, s.w2, s.m2, bothOn])
  const sixMax = rules.sixPlusSix.months.reduce((a, x) => a + x.cap, 0)
  return (
    <>
      <Split
        inputs={
          <>
            <h3 className="m-0 border-b-2 border-graphite pt-5 pb-2 text-[15px] font-extrabold">부모 A</h3>
            <WageField label="월 통상임금" value={s.w} onChange={(w) => set({ w })} />
            <MonthsField label="휴직 기간" value={s.m} max={max} onChange={(m) => set({ m })} />
            <h3 className="m-0 mt-4 border-b-2 border-graphite pt-5 pb-2 text-[15px] font-extrabold">부모 B</h3>
            <WageField label="월 통상임금" value={s.w2} onChange={(w2) => set({ w2 })} showHelp={false} />
            <MonthsField label="휴직 기간" value={s.m2} min={0} max={max} onChange={(m2) => set({ m2 })} />
            <Check checked={s.both} onChange={(both) => set({ both })}>
              두 사람 모두 자녀 생후 {rules.sixPlusSix.childAgeLimitMonths}개월 안에 육아휴직을 씁니다. 체크하면 각자 첫 6개월에 6+6 특례 상한을 적용합니다.
            </Check>
          </>
        }
        result={
          <Total label="부부가 받는 돈" value={c.total}>
            <dl className="m-0 mt-5 grid grid-cols-2 gap-4 border-t border-grid pt-4">
              <div>
                <dt className="flex items-center gap-2 text-[14px] font-semibold"><span className="inline-block h-3 w-3 bg-graphite" />부모 A ({c.a.rows.length}개월)</dt>
                <dd className="m-0 mt-1 text-xl font-bold tabular-nums">{man(c.a.total)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-2 text-[14px] font-semibold"><span className="hatch inline-block h-3 w-3 bg-sheet" />부모 B ({c.b.rows.length}개월)</dt>
                <dd className="m-0 mt-1 text-xl font-bold tabular-nums">{man(c.b.total)}</dd>
              </div>
            </dl>
            <Insight>
              {!bothOn ? (
                <>6+6 특례는 두 사람이 모두 자녀 생후 {rules.sixPlusSix.childAgeLimitMonths}개월 안에 휴직해야 붙습니다. 지금은 일반 육아휴직 기준으로 계산했습니다.</>
              ) : c.bonus > 0 ? (
                <>
                  같은 기간을 일반 육아휴직으로 썼다면 {man(c.generalTotal)}. 6+6 덕분에 <strong className="text-crayon-ink">{man(c.bonus)}</strong> 더 받습니다. 한 사람이 첫 6개월에 받을 수 있는 최대치는 {man(sixMax)}입니다.
                </>
              ) : (
                <>통상임금이 낮아 6+6 특례 상한까지 올라가지 않습니다. 일반 육아휴직과 받는 돈이 같습니다.</>
              )}
            </Insight>
          </Total>
        }
      />
      <ChartBlock legend={<Legend twoParents />}>
        <div className="grid gap-12">
          <div>
            <h3 className="m-0 mb-7 text-[15px] font-bold">부모 A</h3>
            <HeightChart rows={c.a.rows} start={s.start} caption={`부모 A ${c.a.rows.length}개월 월별 급여`} />
          </div>
          {c.b.rows.length > 0 && (
            <div>
              <h3 className="m-0 mb-7 text-[15px] font-bold">부모 B</h3>
              <HeightChart rows={c.b.rows} start={s.start} variant="hatched" caption={`부모 B ${c.b.rows.length}개월 월별 급여`} />
            </div>
          )}
        </div>
      </ChartBlock>
      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        <MonthTable result={c.a} start={s.start} title="부모 A 월별 지급표" />
        {c.b.rows.length > 0 && <MonthTable result={c.b} start={s.start} title="부모 B 월별 지급표" />}
      </div>
      <p className="mt-4 mb-0 text-[13px] leading-relaxed text-lead">
        달 표시는 두 사람이 같은 달에 휴직을 시작한다고 가정했습니다. 실제 특례는 두 번째 부모가 휴직을 시작한 달부터 붙고 먼저 쓴 부모 몫은 소급해 다시 계산되므로, 휴직 순서에 따라 금액이 달라질 수 있습니다.
      </p>
    </>
  )
}

function ReducedPanel({ s, set, rules }: PanelProps) {
  const rh = rules.reducedHours
  const r = useMemo(() => calcReducedHours(rules, s.w, s.hb, s.ha, s.rm), [rules, s.w, s.hb, s.ha, s.rm])
  return (
    <>
      <Split
        inputs={
          <>
            <WageField label="월 통상임금" value={s.w} onChange={(w) => set({ w })} />
            <HoursField label="단축 전 근로시간" value={s.hb} min={1} max={60} onChange={(hb) => set({ hb })} hint="주 소정근로시간 (보통 40시간)" />
            <HoursField label="단축 후 근로시간" value={s.ha} min={rh.minHoursAfter} max={rh.maxHoursAfter} onChange={(ha) => set({ ha })} hint={`주 ${rh.minHoursAfter}~${rh.maxHoursAfter}시간`} />
            <MonthsField label="단축 기간" value={s.rm} max={rh.maxMonths} onChange={(rm) => set({ rm })} hint={`${rh.minDays}일 이상 써야 하고, 고용보험 피보험단위기간 ${rh.requiredInsuredDays}일 이상이 필요합니다.`} />
          </>
        }
        result={
          r.valid ? (
            <Total label={`${r.months}개월 동안 받는 돈`} value={r.total}>
              <Insight>
                매달 <strong>{man(r.monthly)}</strong>을 받습니다. 회사 급여는 줄인 시간만큼 줄고, 이 급여가 그 일부를 메웁니다.
              </Insight>
            </Total>
          ) : (
            <p role="alert" className="m-0 text-[16px] font-semibold text-crayon-ink">
              {r.error}
            </p>
          )
        }
      />
      {r.valid && (
        <section className="mt-10">
          <h2 className="m-0 mb-5 text-xl font-extrabold tracking-[-0.02em]">줄인 시간이 급여로 바뀌는 방식</h2>
          <ReducedDiagram r={r} before={s.hb} after={s.ha} />
        </section>
      )}
    </>
  )
}
