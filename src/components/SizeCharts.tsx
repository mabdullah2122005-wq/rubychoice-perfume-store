import { braBands, cupSteps, letterSizes } from "@/lib/size-charts";

const th = "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-soft";
const td = "px-3 py-2 tabular-nums";

export function BraChart() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="overflow-x-auto rounded-xl border border-parchment">
        <table className="w-full text-sm">
          <caption className="sr-only">Bra band size by underbust measurement</caption>
          <thead className="bg-cream-dark">
            <tr>
              <th scope="col" className={th}>Band</th>
              <th scope="col" className={th}>Underbust (in)</th>
              <th scope="col" className={th}>Underbust (cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment">
            {braBands.map((r) => (
              <tr key={r.band}>
                <td className={`${td} font-semibold`}>{r.band}</td>
                <td className={td}>{r.underbustIn}</td>
                <td className={td}>{r.underbustCm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto rounded-xl border border-parchment self-start">
        <table className="w-full text-sm">
          <caption className="sr-only">Cup size by difference between bust and band</caption>
          <thead className="bg-cream-dark">
            <tr>
              <th scope="col" className={th}>Cup</th>
              <th scope="col" className={th}>Bust − band (in)</th>
              <th scope="col" className={th}>(cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-parchment">
            {cupSteps.map((r) => (
              <tr key={r.cup}>
                <td className={`${td} font-semibold`}>{r.cup}</td>
                <td className={td}>{r.diffIn}</td>
                <td className={td}>{r.diffCm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LetterChart() {
  return (
    <div className="overflow-x-auto rounded-xl border border-parchment">
      <table className="w-full min-w-[520px] text-sm">
        <caption className="sr-only">S to 4XL size chart in inches</caption>
        <thead className="bg-cream-dark">
          <tr>
            <th scope="col" className={th}>Size</th>
            <th scope="col" className={th}>Bust (in)</th>
            <th scope="col" className={th}>Waist (in)</th>
            <th scope="col" className={th}>Hips (in)</th>
            <th scope="col" className={th}>Bra size</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-parchment">
          {letterSizes.map((r) => (
            <tr key={r.size}>
              <td className={`${td} font-semibold`}>{r.size}</td>
              <td className={td}>{r.bustIn}</td>
              <td className={td}>{r.waistIn}</td>
              <td className={td}>{r.hipIn}</td>
              <td className={td}>{r.bra}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
