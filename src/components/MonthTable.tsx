import type { LeaveResult } from '../lib/engine'
import { monthLabel } from '../lib/engine'
import { pct, won } from '../lib/format'

export function MonthTable({ result, start, title }: { result: LeaveResult; start: string; title: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-[14px] tabular-nums">
        <caption className="pb-2 text-left text-[15px] font-bold">{title}</caption>
        <thead>
          <tr className="border-b-2 border-graphite text-left">
            <th scope="col" className="py-2 pr-3 font-semibold">개월</th>
            <th scope="col" className="py-2 pr-3 font-semibold">지급 달</th>
            <th scope="col" className="py-2 pr-3 font-semibold">지급률</th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">적용 상한</th>
            <th scope="col" className="py-2 pr-3 text-right font-semibold">지급액</th>
            <th scope="col" className="py-2 font-semibold">비고</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((r) => (
            <tr key={r.month} className="border-b border-grid">
              <td className="py-2 pr-3">{r.month}개월</td>
              <td className="py-2 pr-3 text-lead">{monthLabel(start, r.month)}</td>
              <td className="py-2 pr-3">{pct(r.rate)}</td>
              <td className="py-2 pr-3 text-right">{won(r.cap)}</td>
              <td className="py-2 pr-3 text-right font-bold">{won(r.pay)}</td>
              <td className="py-2 text-[13px]">
                {r.capped && <span className="font-semibold text-crayon-ink">상한 적용 (−{won(r.raw - r.cap)})</span>}
                {r.floored && <span className="font-semibold">하한 {won(r.floor)} 적용</span>}
                {r.special && <span className="ml-2 text-lead">6+6 특례</span>}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-graphite">
            <td colSpan={4} className="py-2.5 font-bold">합계</td>
            <td className="py-2.5 pr-3 text-right font-extrabold">{won(result.total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
