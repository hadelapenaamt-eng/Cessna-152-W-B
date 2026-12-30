import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { AircraftSpecs, WeightBalanceCalculations } from '../types/aircraft';

interface CGEnvelopeChartProps {
  calc: WeightBalanceCalculations;
  specs: AircraftSpecs;
}

export const CGEnvelopeChart: React.FC<CGEnvelopeChartProps> = ({ calc, specs }) => {
  // Chart viewport dimensions
  const W = 620;
  const H = 370;
  const padL = 62;
  const padR = 26;
  const padT = 24;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  // Dynamic bounds so extreme exceedance test cases remain visible inside the chart
  const minCg = Math.min(28.5, Math.floor(Math.min(specs.forwardCgBase, calc.cg, calc.zeroFuelCg) - 1.5));
  const maxCg = Math.max(39.5, Math.ceil(Math.max(specs.aftCgLimit, calc.cg, calc.zeroFuelCg) + 1.5));
  const minWt = Math.min(1000, specs.minEnvelopeWeight);
  const maxWt = Math.max(1820, Math.ceil(Math.max(specs.maxGrossWeight, calc.totalWeight) / 100) * 100 + 80);

  const xScale = (cgVal: number) => padL + ((cgVal - minCg) / (maxCg - minCg)) * plotW;
  const yScale = (wtVal: number) => padT + plotH - ((wtVal - minWt) / (maxWt - minWt)) * plotH;

  // Approved Cessna 152 Normal Category Envelope Polygon points
  const envelopePoints = [
    [specs.forwardCgBase, specs.minEnvelopeWeight],
    [specs.forwardCgBase, specs.forwardCgInflectionWeight],
    [specs.forwardCgMaxWeight, specs.maxGrossWeight],
    [specs.aftCgLimit, specs.maxGrossWeight],
    [specs.aftCgLimit, specs.minEnvelopeWeight],
  ];
  const envelopePolygonStr = envelopePoints
    .map(([x, y]) => `${xScale(x).toFixed(1)},${yScale(y).toFixed(1)}`)
    .join(' ');

  // Safe inner margin (0.4" inside CG limits, 95% max gross weight)
  const cautionWeight = specs.maxGrossWeight * 0.95;
  const safePolygonStr = [
    [specs.forwardCgBase + 0.4, specs.minEnvelopeWeight],
    [specs.forwardCgBase + 0.4, Math.min(specs.forwardCgInflectionWeight, cautionWeight)],
    [
      specs.forwardCgBase +
        0.4 +
        (specs.forwardCgMaxWeight - specs.forwardCgBase) *
          Math.max(
            0,
            (cautionWeight - specs.forwardCgInflectionWeight) /
              Math.max(1, specs.maxGrossWeight - specs.forwardCgInflectionWeight)
          ),
      cautionWeight,
    ],
    [specs.aftCgLimit - 0.4, cautionWeight],
    [specs.aftCgLimit - 0.4, specs.minEnvelopeWeight],
  ]
    .map(([x, y]) => `${xScale(x).toFixed(1)},${yScale(y).toFixed(1)}`)
    .join(' ');

  const statusColor =
    calc.statusLevel === 'red' ? '#EF4444' : calc.statusLevel === 'yellow' ? '#EAB308' : '#22C55E';

  const cgPx = xScale(calc.cg);
  const wtPy = yScale(calc.totalWeight);
  const zfwPx = xScale(calc.zeroFuelCg);
  const zfwPy = yScale(calc.zeroFuelWeight);

  // Axis Ticks
  const xTicks: number[] = [];
  for (let x = Math.ceil(minCg); x <= Math.floor(maxCg); x += 1) {
    xTicks.push(x);
  }
  const yTicks: number[] = [];
  for (let y = Math.ceil(minWt / 100) * 100; y <= maxWt; y += 100) {
    yTicks.push(y);
  }

  return (
    <div className="bg-[#202020] border border-[#333333] rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-wide text-white">
            Center of Gravity Envelope
          </h2>
          <p className="text-xs text-gray-400">
            Approved {specs.model} weight vs. CG arm loading envelope ({specs.dataSourceType === 'sample' ? 'Sample POH Reference' : 'Verified Aircraft Data'})
          </p>
        </div>
        <div
          className={`px-3 py-1.5 rounded border text-xs font-mono font-semibold flex items-center gap-2 ${
            calc.statusLevel === 'red'
              ? 'bg-red-950/60 border-red-500/40 text-red-400'
              : calc.statusLevel === 'yellow'
                ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
          }`}
        >
          {calc.statusLevel === 'red' && <XCircle className="w-4 h-4 shrink-0" />}
          {calc.statusLevel === 'yellow' && <AlertTriangle className="w-4 h-4 shrink-0" />}
          {calc.statusLevel === 'green' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{calc.statusLevel === 'green' ? 'SAFE · WITHIN ENVELOPE' : calc.statusLevel === 'yellow' ? 'CAUTION · APPROACHING LIMIT' : 'WARNING · OUTSIDE LIMITS'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* SVG Envelope Chart */}
        <div className="lg:col-span-8 bg-[#151515] border border-[#333333] rounded-md p-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
            {/* Horizontal Weight Grid Lines */}
            {yTicks.map((wt) => {
              const py = yScale(wt);
              const isMaxGross = Math.abs(wt - specs.maxGrossWeight) < 1;
              return (
                <g key={`y-${wt}`}>
                  <line
                    x1={padL}
                    y1={py}
                    x2={W - padR}
                    y2={py}
                    stroke={isMaxGross ? '#EF4444' : '#262626'}
                    strokeWidth={isMaxGross ? 1.2 : 1}
                    strokeDasharray={isMaxGross ? '4 4' : undefined}
                  />
                  <text
                    x={padL - 8}
                    y={py + 3.5}
                    textAnchor="end"
                    fill="#9CA3AF"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {wt}
                  </text>
                </g>
              );
            })}

            {/* Vertical CG Grid Lines */}
            {xTicks.map((cgVal) => {
              const px = xScale(cgVal);
              return (
                <g key={`x-${cgVal}`}>
                  <line
                    x1={px}
                    y1={padT}
                    x2={px}
                    y2={H - padB}
                    stroke="#262626"
                    strokeWidth="1"
                  />
                  <text
                    x={px}
                    y={H - padB + 16}
                    textAnchor="middle"
                    fill="#9CA3AF"
                    fontSize="10.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {cgVal}&quot;
                  </text>
                </g>
              );
            })}

            {/* Approved Envelope Outer Zone (Yellow Caution Outer Margin) */}
            <polygon
              points={envelopePolygonStr}
              fill="rgba(234, 179, 8, 0.10)"
              stroke="#60A5FA"
              strokeWidth="2"
            />

            {/* Safe Nominal Core Zone (Green) */}
            <polygon
              points={safePolygonStr}
              fill="rgba(34, 197, 94, 0.16)"
              stroke="rgba(34, 197, 94, 0.45)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Max Gross Weight Horizontal Limit Line */}
            <line
              x1={padL}
              y1={yScale(specs.maxGrossWeight)}
              x2={W - padR}
              y2={yScale(specs.maxGrossWeight)}
              stroke="#EF4444"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={W - padR - 4}
              y={yScale(specs.maxGrossWeight) - 6}
              textAnchor="end"
              fill="#F87171"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              MAX GROSS {specs.maxGrossWeight} LBS
            </text>

            {/* Aft CG Vertical Limit Line */}
            <line
              x1={xScale(specs.aftCgLimit)}
              y1={padT}
              x2={xScale(specs.aftCgLimit)}
              y2={H - padB}
              stroke="#F59E0B"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
            <text
              x={xScale(specs.aftCgLimit) + 4}
              y={padT + 12}
              fill="#FBBF24"
              fontSize="9.5"
              fontFamily="JetBrains Mono, monospace"
            >
              AFT {specs.aftCgLimit}&quot;
            </text>

            {/* Fuel Burn Vector (ZFW CG -> Takeoff CG) */}
            {calc.totalWeight > calc.zeroFuelWeight && (
              <line
                x1={zfwPx}
                y1={zfwPy}
                x2={cgPx}
                y2={wtPy}
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {/* ZFW Point */}
            {calc.totalWeight > calc.zeroFuelWeight && (
              <g>
                <circle
                  cx={zfwPx}
                  cy={zfwPy}
                  r="4.5"
                  fill="#151515"
                  stroke="#94A3B8"
                  strokeWidth="2"
                />
                <text
                  x={zfwPx + 8}
                  y={zfwPy + 3}
                  fill="#94A3B8"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ZFW
                </text>
              </g>
            )}

            {/* Live Aircraft Crosshairs */}
            <line
              x1={padL}
              y1={wtPy}
              x2={cgPx}
              y2={wtPy}
              stroke={statusColor}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            <line
              x1={cgPx}
              y1={wtPy}
              x2={cgPx}
              y2={H - padB}
              stroke={statusColor}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />

            {/* Live Aircraft Operating Point */}
            <circle
              cx={cgPx}
              cy={wtPy}
              r="11"
              fill={statusColor}
              fillOpacity="0.22"
            />
            <circle
              cx={cgPx}
              cy={wtPy}
              r="5.5"
              fill={statusColor}
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            <text
              x={cgPx + (cgPx > W - 150 ? -12 : 12)}
              y={wtPy - 10}
              textAnchor={cgPx > W - 150 ? 'end' : 'start'}
              fill="#FFFFFF"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              TOW ({calc.cg.toFixed(2)}&quot;, {calc.totalWeight.toFixed(0)} lbs)
            </text>

            {/* Chart Axes */}
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#525252" strokeWidth="1.5" />
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#525252" strokeWidth="1.5" />

            {/* Axis Titles */}
            <text
              x={padL + plotW / 2}
              y={H - 8}
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="11"
              fontWeight="600"
            >
              Center of Gravity (Inches Aft of Datum)
            </text>
            <text
              x={16}
              y={padT + plotH / 2}
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="11"
              fontWeight="600"
              transform={`rotate(-90, 16, ${padT + plotH / 2})`}
            >
              Loaded Weight (lbs)
            </text>
          </svg>
        </div>

        {/* Beside-Graph Live CG Readout & Limits Panel */}
        <div className="lg:col-span-4 bg-[#151515] border border-[#333333] rounded-md p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="border-b border-[#2D2D2D] pb-3">
              <div className="text-xs text-gray-400 mb-1">Calculated Center of Gravity</div>
              <div
                className="font-mono text-3xl font-bold tabular-nums"
                style={{ color: statusColor }}
              >
                {calc.cg.toFixed(2)} <span className="text-base font-normal text-gray-400">in</span>
              </div>
              <div className="text-xs font-mono text-gray-400 mt-1 tabular-nums">
                Approx. {calc.cgPercentMacApprox.toFixed(1)}% MAC · ZFW CG {calc.zeroFuelCg.toFixed(2)}&quot;
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-[#242424]">
                <span className="text-gray-400">Active Forward CG Limit</span>
                <span className="font-mono text-blue-400 font-semibold tabular-nums">
                  {calc.activeForwardCgLimit.toFixed(2)} in
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#242424]">
                <span className="text-gray-400">Approved Aft CG Limit</span>
                <span className="font-mono text-amber-400 font-semibold tabular-nums">
                  {calc.aftCgLimit.toFixed(2)} in
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#242424]">
                <span className="text-gray-400">Forward Margin</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    calc.isForwardCgExceeded ? 'text-red-400' : 'text-gray-200'
                  }`}
                >
                  {(calc.cg - calc.activeForwardCgLimit >= 0 ? '+' : '')}
                  {(calc.cg - calc.activeForwardCgLimit).toFixed(2)} in
                </span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-[#242424]">
                <span className="text-gray-400">Aft Margin</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    calc.isAftCgExceeded ? 'text-red-400' : 'text-gray-200'
                  }`}
                >
                  {(calc.aftCgLimit - calc.cg >= 0 ? '+' : '')}
                  {(calc.aftCgLimit - calc.cg).toFixed(2)} in
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-400">Weight Margin</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    calc.isOverweight ? 'text-red-400' : 'text-gray-200'
                  }`}
                >
                  {calc.isOverweight
                    ? `-${calc.overweightAmount.toFixed(1)} lbs (OVER)`
                    : `+${(specs.maxGrossWeight - calc.totalWeight).toFixed(1)} lbs`}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#2D2D2D] text-[11px] text-gray-400 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block shrink-0" />
              <span>Green: Within approved weight &amp; CG limits</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block shrink-0" />
              <span>Yellow: Within 0.40&quot; of CG or 5% of gross limit</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block shrink-0" />
              <span>Red: Exceeds approved envelope limits</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
