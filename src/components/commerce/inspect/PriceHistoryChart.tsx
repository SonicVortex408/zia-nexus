import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PriceHistory } from "@/lib/priceHistory";

/**
 * Six-month price line (single series → no legend; the heading names it). Step line because prices change in
 * steps, recessive horizontal grid, dashed 6-month average, direct label on "now", crosshair tooltip, table view.
 * GSAP draws the line in once the panel has opened.
 */
export function PriceHistoryChart({ h, name }: { h: PriceHistory; name: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [table, setTable] = useState(false);
  const last = h.points[h.points.length - 1];
  const pad = Math.max(4, Math.round((h.high - h.low) * 0.25));

  useEffect(() => {
    if (table) return;
    const id = requestAnimationFrame(() => {
      const path = wrap.current?.querySelector<SVGPathElement>(".recharts-line-curve");
      if (!path) return;
      const len = path.getTotalLength();
      gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.out", delay: 0.25, onComplete: () => { path.style.strokeDasharray = "none"; } });
      gsap.fromTo(wrap.current!.querySelectorAll(".now-dot"), { scale: 0, transformOrigin: "center" }, { scale: 1, duration: 0.35, delay: 1.25, ease: "back.out(2)" });
    });
    return () => cancelAnimationFrame(id);
  }, [table]);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price, last 6 months</p>
        <button type="button" onClick={() => setTable((t) => !t)} className="text-[11px] font-semibold text-ink-muted underline-offset-2 hover:underline">{table ? "Chart" : "Table"}</button>
      </div>
      {table ? (
        <div className="mt-2 max-h-44 overflow-y-auto text-xs">
          <table className="w-full"><caption className="sr-only">Weekly price of {name}</caption>
            <thead><tr className="text-left text-muted-foreground"><th className="py-1 font-medium">Week of</th><th className="py-1 text-right font-medium">Price</th></tr></thead>
            <tbody>{[...h.points].reverse().map((p) => <tr key={p.t} className="border-t border-border"><td className="py-1">{p.label}</td><td className="py-1 text-right tabular-nums">${p.price}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div ref={wrap} className="mt-2 h-40 w-full" aria-label={`Price of ${name} over 6 months: low $${h.low}, high $${h.high}, average $${h.avg}, now $${last.price}`} role="img">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={h.points} margin={{ top: 14, right: 44, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={6} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <YAxis domain={[h.low - pad, h.high + pad]} tickLine={false} axisLine={false} width={40} tickCount={4} tickFormatter={(v) => `$${Math.round(v)}`} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <ReferenceLine y={h.avg} stroke="var(--muted-foreground)" strokeDasharray="4 4" strokeWidth={1} label={{ value: `avg $${h.avg}`, position: "insideTopLeft", fontSize: 10, fill: "var(--muted-foreground)" }} />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
                isAnimationActive={false}
                content={({ active, payload }) => active && payload?.length ? (
                  <div className="rounded-lg bg-surface-elevated px-2.5 py-1.5 text-xs text-ink shadow ring-1 ring-border">
                    <p className="text-muted-foreground">Week of {payload[0].payload.label}</p>
                    <p className="font-semibold tabular-nums">${payload[0].value}</p>
                  </div>
                ) : null}
              />
              <Line
                type="stepAfter" dataKey="price" stroke="var(--ink)" strokeWidth={2} isAnimationActive={false}
                dot={(props: { cx?: number; cy?: number; index?: number }) => props.index === h.points.length - 1
                  ? <g key="now"><circle className="now-dot" cx={props.cx} cy={props.cy} r={4.5} fill="var(--ink)" stroke="var(--surface-elevated, white)" strokeWidth={2} /><text x={(props.cx ?? 0) + 8} y={(props.cy ?? 0) + 4} fontSize={11} fontWeight={600} fill="var(--ink)">${last.price}</text></g>
                  : <g key={props.index} />}
                activeDot={{ r: 4, fill: "var(--ink)", stroke: "var(--surface-elevated, white)", strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
