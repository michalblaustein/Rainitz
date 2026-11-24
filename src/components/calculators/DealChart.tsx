import React, { useState, useMemo } from "react";
import { formatCurrency } from "../../lib/dealCalculator";

interface DealChartProps {
  debt: number[];
  equityLine: number[];
}

export default function DealChart({ debt, equityLine }: DealChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const height = 210;
  const padLeft = 52;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { maxVal, n, debtPath, eqPath, yTicks } = useMemo(() => {
    const len = Math.max(debt.length, equityLine.length, 2);
    const maxV = Math.max(1, ...debt, ...equityLine);
    // Round up slightly for clean gridlines
    const niceMax = Math.ceil(maxV / 100000) * 100000 || maxV;

    // RTL time axis: month 0 on right, month S on left (matching the original calculator's visual flow)
    const getX = (i: number) => width - padRight - (i / Math.max(1, len - 1)) * plotW;
    const getY = (val: number) => height - padBottom - (Math.max(0, val) / niceMax) * plotH;

    const makePath = (arr: number[]) =>
      arr
        .map((v, i) => `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
        .join(" ");

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
      val: niceMax * frac,
      y: getY(niceMax * frac),
    }));

    return {
      maxVal: niceMax,
      n: len,
      debtPath: makePath(debt),
      eqPath: makePath(equityLine),
      yTicks: ticks,
    };
  }, [debt, equityLine, width, height, padLeft, padRight, padTop, padBottom, plotW, plotH]);

  const getX = (i: number) => width - padRight - (i / Math.max(1, n - 1)) * plotW;
  const getY = (val: number) => height - padBottom - (Math.max(0, val) / maxVal) * plotH;

  const handlePointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padLeft, Math.min(width - padRight, relX));
    const ratioFromRight = (width - padRight - clampedX) / plotW;
    const idx = Math.round(ratioFromRight * (n - 1));
    setHoverIdx(Math.max(0, Math.min(n - 1, idx)));
  };

  const hasData = useMemo(
    () => debt.some((v) => v > 0) || equityLine.some((v) => v > 0),
    [debt, equityLine]
  );

  const activeMonth = hoverIdx !== null ? hoverIdx : n - 1;
  const activeDebt = debt[activeMonth] ?? 0;
  const activeEq = equityLine[activeMonth] ?? 0;

  if (!hasData) {
    return (
      <div className="mt-4 bg-white rounded-xl p-5 text-center text-babun-primary">
        <p className="text-xs font-semibold text-zinc-500">
          הזינו נתוני עסקה להצגת גרף יתרת המשכנתא מול הכסף שיוצא מהכיס
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 bg-white rounded-xl p-3.5 text-babun-primary">
      {/* Legend & live hovered readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px]">
        <div className="flex items-center gap-3.5 font-bold">
          <span className="inline-flex items-center gap-1.5 text-black">
            <span className="w-2.5 h-2.5 rounded-xs bg-black inline-block" />
            יתרת המשכנתא
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#a68500]">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#e0b800] inline-block" />
            כסף שיצא מהכיס
          </span>
        </div>
        <span className="text-zinc-500 font-medium tabular-nums">
          {hoverIdx !== null ? `חודש ${hoverIdx}` : `סה״כ ${n - 1} חודשים`}
        </span>
      </div>

      {/* Hover metric strip */}
      <div className="flex items-center justify-between text-[11px] bg-zinc-50 border border-zinc-200/80 rounded-lg px-2.5 py-1.5 mb-2 tabular-nums">
        <span className="text-zinc-600">
          משכנתא: <strong className="text-black" dir="ltr">{formatCurrency(activeDebt)}</strong>
        </span>
        <span className="text-zinc-600">
          מהכיס: <strong className="text-[#9a7b00]" dir="ltr">{formatCurrency(activeEq)}</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none cursor-crosshair"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="גרף יתרת משכנתא מול כסף שיצא מהכיס לאורך חודשי העסקה"
      >
        {/* Horizontal gridlines & Y-axis labels */}
        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={t.y}
              x2={width - padRight}
              y2={t.y}
              stroke="#ecece8"
              strokeWidth="1"
            />
            <text
              x={padLeft - 6}
              y={t.y + 4}
              textAnchor="end"
              fill="#71717a"
              fontSize="11"
              className="tabular-nums"
            >
              {Math.round(t.val / 1000).toLocaleString("he-IL")}K
            </text>
          </g>
        ))}

        {/* X-axis start / mid / end month markers */}
        {[0, Math.floor((n - 1) / 2), n - 1].map((m, idx) => (
          <text
            key={idx}
            x={getX(m)}
            y={height - 6}
            textAnchor={idx === 0 ? "end" : idx === 2 ? "start" : "middle"}
            fill="#71717a"
            fontSize="11"
            className="tabular-nums"
          >
            חודש {m}
          </text>
        ))}

        {/* Equity out-of-pocket line */}
        <path
          d={eqPath}
          fill="none"
          stroke="#e0b800"
          strokeWidth="2.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Mortgage balance line */}
        <path
          d={debtPath}
          fill="none"
          stroke="#000000"
          strokeWidth="2.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Interactive crosshair */}
        {hoverIdx !== null && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={padTop}
              x2={getX(hoverIdx)}
              y2={height - padBottom}
              stroke="#a1a1aa"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(activeEq)}
              r="4.5"
              fill="#e0b800"
              stroke="#fff"
              strokeWidth="1.5"
            />
            <circle
              cx={getX(hoverIdx)}
              cy={getY(activeDebt)}
              r="4.5"
              fill="#000000"
              stroke="#fff"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
