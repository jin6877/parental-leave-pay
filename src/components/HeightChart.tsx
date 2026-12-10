import type { MonthRow } from '../lib/engine'
import { monthLabel } from '../lib/engine'
import { manShort } from '../lib/format'

/**
 * 키재기 차트 — 문틀에 연필로 키를 재듯 달마다 받는 돈을 막대로 쌓고,
 * 그 달의 상한을 주황 크레파스 계단선(천장)으로 긋는다.
 */
export function HeightChart({ rows, start, variant = 'solid', caption }: { rows: MonthRow[]; start: string; variant?: 'solid' | 'hatched'; caption: string }) {
  const n = rows.length
  if (!n) return null
  const peak = Math.max(...rows.map((r) => Math.max(r.cap, r.pay)))
  const maxRaw = Math.max(...rows.map((r) => r.raw))
  const want = Math.max(peak * 1.15, Math.min(maxRaw, peak * 1.6) * 1.06)
  const top = Math.ceil(want / 500_000) * 500_000
  const y = (v: number) => (Math.min(v, top) / top) * 100
  const stepGrid = top > 3_000_000 ? 1_000_000 : 500_000
  const gridLines: number[] = []
  for (let v = stepGrid; v < top; v += stepGrid) gridLines.push(v)

  // 상한 계단선 (viewBox: x = 칸 index, y = 0~100 아래로)
  let d = ''
  rows.forEach((r, i) => {
    const yy = 100 - y(r.cap)
    d += i === 0 ? `M0 ${yy} H1` : ` V${yy} H${i + 1}`
  })
  // 상한 값이 바뀌는 첫 칸에만 손글씨 주석
  const capNotes = rows.filter((r, i) => i === 0 || rows[i - 1].cap !== r.cap)

  const dense = n > 12
  return (
    <figure className="m-0">
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="flex">
        {/* y축 */}
        <div className="relative w-9 shrink-0 sm:w-11" aria-hidden>
          {gridLines.map((v) => (
            <span key={v} className="absolute right-1.5 translate-y-1/2 text-[11px] tabular-nums text-lead" style={{ bottom: `${y(v)}%` }}>
              {manShort(v)}
            </span>
          ))}
          <span className="absolute right-1.5 -top-5 text-[11px] text-lead">만 원</span>
        </div>

        <div className="relative h-64 flex-1 border-b-2 border-l-2 border-graphite sm:h-80" role="img" aria-label={caption}>
          {gridLines.map((v) => (
            <div key={v} className="absolute inset-x-0 border-t border-dashed border-graphite/25" style={{ bottom: `${y(v)}%` }} aria-hidden />
          ))}

          <div className="absolute inset-0 flex" aria-hidden>
            {rows.map((r) => {
              const lostTop = r.capped ? Math.min(r.raw, top) : r.pay
              return (
                <div key={r.month} className="relative h-full flex-1">
                  {r.capped && (
                    <div className="lost bar-grow absolute left-[18%] right-[18%]" style={{ bottom: `${y(r.pay)}%`, height: `${y(lostTop) - y(r.pay)}%` }}>
                      {r.raw > top && <span className="absolute -top-5 left-1/2 -translate-x-1/2 font-hand text-sm font-bold text-crayon-ink">↑</span>}
                    </div>
                  )}
                  <div className={`bar-grow absolute bottom-0 left-[18%] right-[18%] ${variant === 'solid' ? 'bg-graphite' : 'hatch bg-sheet'}`} style={{ height: `${y(r.pay)}%` }} />
                  {/* 연필 눈금: 막대 머리에서 칸 폭만큼 긋는 선 */}
                  <div className="bar-grow absolute left-[6%] right-[6%] border-t-2 border-graphite" style={{ bottom: `${y(r.pay)}%` }} />
                </div>
              )
            })}
          </div>

          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${n} 100`} preserveAspectRatio="none" aria-hidden>
            <path d={d} fill="none" stroke="var(--color-crayon)" strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>

          {capNotes.map((r) => (
            <span
              key={r.month}
              className="absolute z-10 whitespace-nowrap bg-sheet px-1 py-0.5 font-hand text-[14px] font-bold leading-none text-crayon-ink outline-2 outline-crayon sm:text-[17px]"
              style={{ left: `calc(${((r.month - 1) / n) * 100}% + 4px)`, bottom: `calc(${y(r.cap)}% + 8px)` }}
              aria-hidden
            >
              상한 {manShort(r.cap)}
            </span>
          ))}
        </div>
      </div>

      {/* x축: 개월차 / 지급액(연필 손글씨) / 달 */}
      <div className="ml-9 flex sm:ml-11" aria-hidden>
        {rows.map((r) => (
          <div key={r.month} className="flex-1 pt-1.5 text-center leading-tight">
            <div className="text-[11px] font-semibold tabular-nums sm:text-xs">{r.month}</div>
            <div className={`font-hand font-bold tabular-nums ${dense ? 'hidden text-[15px] sm:block' : n > 9 ? 'hidden text-[17px] sm:block' : 'text-[13px] sm:text-[17px]'}`}>{manShort(r.pay)}</div>
            <div className={`text-[10px] tabular-nums text-lead ${dense ? 'hidden md:block' : 'hidden sm:block'}`}>{monthLabel(start, r.month).slice(2)}</div>
          </div>
        ))}
      </div>
    </figure>
  )
}

export function Legend({ hatched = false, twoParents = false }: { hatched?: boolean; twoParents?: boolean }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[13px] text-lead">
      {twoParents ? (
        <>
          <li className="flex items-center gap-2"><span className="inline-block h-3.5 w-3.5 bg-graphite" />부모 A가 받는 돈</li>
          <li className="flex items-center gap-2"><span className="hatch inline-block h-3.5 w-3.5 bg-sheet" />부모 B가 받는 돈</li>
        </>
      ) : (
        <li className="flex items-center gap-2"><span className={`inline-block h-3.5 w-3.5 ${hatched ? 'hatch bg-sheet' : 'bg-graphite'}`} />받는 돈</li>
      )}
      <li className="flex items-center gap-2"><span className="lost inline-block h-3.5 w-3.5" />상한 때문에 못 받는 돈</li>
      <li className="flex items-center gap-2"><span className="inline-block h-[3px] w-5 rounded-full bg-crayon" />그 달의 상한</li>
    </ul>
  )
}
