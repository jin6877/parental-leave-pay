import { useEffect, useId, useState, type ReactNode } from 'react'
import { man } from '../lib/format'

/** 입력지 한 줄: 왼쪽 라벨 칸 / 오른쪽 기재 칸 (괘선 행) */
export function Row({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-1.5 border-b border-grid py-4 sm:grid-cols-[9.5rem_1fr] sm:items-start">
      <label htmlFor={htmlFor} className="pt-2 text-[15px] font-semibold">
        {label}
      </label>
      <div>
        {children}
        {hint && <p className="mt-1.5 text-[13px] leading-relaxed text-lead">{hint}</p>}
      </div>
    </div>
  )
}

const inputCls =
  'w-full border-0 border-b-2 border-graphite bg-transparent px-0 py-1.5 text-xl font-bold tabular-nums outline-none focus-visible:border-crayon-ink focus-visible:outline-none'

export function WageField({ label, value, onChange, showHelp = true }: { label: string; value: number; onChange: (n: number) => void; showHelp?: boolean }) {
  const id = useId()
  const [text, setText] = useState(value ? value.toLocaleString('ko-KR') : '')
  useEffect(() => {
    setText((t) => (Number(t.replace(/[^\d]/g, '')) === value ? t : value ? value.toLocaleString('ko-KR') : ''))
  }, [value])
  return (
    <Row
      label={label}
      htmlFor={id}
      hint={
        <>
          {value > 0 ? <span className="font-semibold text-graphite">= 월 {man(value)}</span> : '월 금액을 원 단위로 입력하세요.'}
          {showHelp && <><br />통상임금은 기본급+고정수당. 상여·성과급은 빠지는 경우가 많아요.</>}
        </>
      }
    >
      <div className="flex items-baseline gap-2">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          className={inputCls}
          value={text}
          placeholder="3,000,000"
          onChange={(e) => {
            const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 9)
            const n = Number(digits || 0)
            setText(digits ? n.toLocaleString('ko-KR') : '')
            onChange(n)
          }}
        />
        <span className="text-lg font-semibold">원</span>
      </div>
    </Row>
  )
}

export function MonthsField({ label, value, min = 1, max, onChange, hint }: { label: string; value: number; min?: number; max: number; onChange: (n: number) => void; hint?: ReactNode }) {
  const id = useId()
  const v = Math.min(value, max)
  const step = (d: number) => onChange(Math.max(min, Math.min(max, v + d)))
  return (
    <Row label={label} htmlFor={id} hint={hint}>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => step(-1)} aria-label="한 달 줄이기" className="h-9 w-9 shrink-0 border-2 border-graphite text-lg font-bold hover:bg-graphite hover:text-paper disabled:opacity-30" disabled={v <= min}>
          −
        </button>
        <input id={id} type="range" min={min} max={max} value={v} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
        <button type="button" onClick={() => step(1)} aria-label="한 달 늘리기" className="h-9 w-9 shrink-0 border-2 border-graphite text-lg font-bold hover:bg-graphite hover:text-paper disabled:opacity-30" disabled={v >= max}>
          +
        </button>
        <output htmlFor={id} className="w-[4.5rem] shrink-0 text-right text-xl font-bold tabular-nums">
          {v}개월
        </output>
      </div>
    </Row>
  )
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (b: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-b border-grid py-4 text-[15px] leading-relaxed">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-graphite" />
      <span>{children}</span>
    </label>
  )
}

export function HoursField({ label, value, onChange, min, max, hint }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; hint?: ReactNode }) {
  const id = useId()
  return (
    <Row label={label} htmlFor={id} hint={hint}>
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-semibold">주</span>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          className={inputCls + ' max-w-[6rem] text-center'}
          value={value || ''}
          onChange={(e) => onChange(Math.max(0, Math.min(max, Number(e.target.value) || 0)))}
        />
        <span className="text-lg font-semibold">시간</span>
      </div>
    </Row>
  )
}
