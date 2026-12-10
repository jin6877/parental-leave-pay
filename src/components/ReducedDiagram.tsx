import type { ReducedResult } from '../lib/engine'
import { man } from '../lib/format'

/** 한 주를 가로 자로 펼쳐, 줄인 시간 중 어느 구간이 얼마로 바뀌는지 보여준다. */
export function ReducedDiagram({ r, before, after }: { r: ReducedResult; before: number; after: number }) {
  const w = (h: number) => `${(h / before) * 100}%`
  return (
    <figure className="m-0">
      <figcaption className="sr-only">
        주 {before}시간 중 {after}시간 근무, 줄인 {r.reduction}시간 중 첫 {r.firstHours}시간은 월 {man(r.firstPay)}, 나머지 {r.restHours}시간은 월 {man(r.restPay)}
      </figcaption>
      <div className="flex h-20 border-2 border-graphite sm:h-24" aria-hidden>
        <div className="flex items-end bg-sheet p-2 text-[13px] font-semibold" style={{ width: w(after) }}>
          <span className="truncate">근무 {after}시간</span>
        </div>
        <div className="flex items-end border-l-2 border-graphite bg-graphite p-2 text-[13px] font-semibold text-paper" style={{ width: w(r.firstHours) }}>
          <span className="truncate">{r.firstHours}h</span>
        </div>
        {r.restHours > 0 && (
          <div className="hatch flex items-end border-l-2 border-graphite bg-sheet p-2" style={{ width: w(r.restHours) }}>
            <span className="truncate bg-sheet px-1 text-[13px] font-semibold">{r.restHours}h</span>
          </div>
        )}
      </div>
      {/* 눈금자 */}
      <div className="relative mt-1 h-5 text-[11px] tabular-nums text-lead" aria-hidden>
        {Array.from({ length: Math.floor(before / 5) + 1 }, (_, i) => i * 5).map((h) => (
          <span key={h} className="absolute -translate-x-1/2" style={{ left: w(h) }}>
            {h}
          </span>
        ))}
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="border-l-4 border-graphite pl-4">
          <dt className="text-[14px] font-semibold">최초 {r.firstHours}시간 단축분</dt>
          <dd className="m-0 mt-1 font-hand text-2xl font-bold">월 {man(r.firstPay)}</dd>
          <dd className="m-0 text-[13px] text-lead">
            {man(r.firstBase)} × {r.firstHours} ÷ {before}
          </dd>
        </div>
        <div className="border-l-4 border-dashed border-graphite pl-4">
          <dt className="text-[14px] font-semibold">나머지 {r.restHours}시간 단축분</dt>
          <dd className="m-0 mt-1 font-hand text-2xl font-bold">월 {man(r.restPay)}</dd>
          <dd className="m-0 text-[13px] text-lead">
            {r.restHours > 0 ? `${man(r.restBase)}(통상임금 80%, 상·하한 적용) × ${r.restHours} ÷ ${before}` : '10시간 이하로 줄이면 이 구간은 없습니다.'}
          </dd>
        </div>
      </dl>
    </figure>
  )
}
