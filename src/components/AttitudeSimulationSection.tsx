import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, AlertOctagon, CheckCircle2 } from 'lucide-react';
import { AircraftSpecs, LoadingPreset, WeightBalanceCalculations } from '../types/aircraft';
import { LOADING_PRESETS } from '../utils/weightBalance';

interface AttitudeSimulationSectionProps {
  calc: WeightBalanceCalculations;
  specs: AircraftSpecs;
  onApplyPreset: (preset: LoadingPreset) => void;
}

export const AttitudeSimulationSection: React.FC<AttitudeSimulationSectionProps> = ({
  calc,
  specs,
  onApplyPreset,
}) => {
  const getPreset = (id: LoadingPreset['id']) =>
    LOADING_PRESETS.find((p) => p.id === id) ?? LOADING_PRESETS[0];

  const isTailDown = calc.attitudeCondition === 'TAIL_DOWN';
  const isNoseDown = calc.attitudeCondition === 'NOSE_DOWN';
  const isLevel = calc.attitudeCondition === 'LEVEL';

  const scenarios = [
    {
      code: 'Scenario A',
      title: 'Excessive Aft Loading',
      presetId: 'aft_cg' as const,
      active: isTailDown,
      bannerText: 'AFT CG LIMIT EXCEEDED – TAIL-DOWN CONDITION',
      summary:
        'Heavy baggage/cargo aft of 36.5 in moves the CG beyond the approved aft limit, visibly lowering the tail and raising the nose.',
      accent: 'red',
    },
    {
      code: 'Scenario B',
      title: 'Excessive Forward Loading',
      presetId: 'forward_cg' as const,
      active: isNoseDown,
      bannerText: 'FORWARD CG LIMIT EXCEEDED – NOSE-DOWN CONDITION',
      summary:
        'Heavy forward loading moves the CG ahead of the active forward limit, visibly lowering the nose and raising the tail.',
      accent: 'red',
    },
    {
      code: 'Scenario C',
      title: 'Overweight Aircraft',
      presetId: 'max_gross' as const,
      active: calc.isOverweight,
      bannerText: 'MAXIMUM GROSS WEIGHT EXCEEDED',
      summary: `Total loaded weight exceeds ${specs.maxGrossWeight} lbs maximum allowable gross weight. Displays excess weight above limit.`,
      accent: 'red',
    },
    {
      code: 'Scenario D',
      title: 'Properly Loaded Aircraft',
      presetId: 'normal' as const,
      active: calc.statusLevel === 'green' && isLevel,
      bannerText: 'WEIGHT AND BALANCE WITHIN LIMITS',
      summary:
        'All station weights and calculated CG lie within the approved envelope. Aircraft remains in a normal level attitude.',
      accent: 'green',
    },
  ];

  return (
    <section
      id="attitude-simulation"
      className="bg-[#202020] border border-[#333333] rounded-lg p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">
            AIRCRAFT ATTITUDE SIMULATION
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Physical lateral-axis pitch response driven strictly by calculated Center of Gravity relative to approved forward and aft limits
          </p>
        </div>

        {/* Live Attitude Readout Box */}
        <div
          className={`px-4 py-2.5 rounded-md border flex items-center gap-3 ${
            isTailDown || isNoseDown
              ? 'bg-red-950/60 border-red-500/50 text-red-200'
              : calc.isOverweight
                ? 'bg-red-950/60 border-red-500/50 text-red-200'
                : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
          }`}
        >
          {isTailDown && <ArrowUpRight className="w-5 h-5 text-red-400 shrink-0" />}
          {isNoseDown && <ArrowDownRight className="w-5 h-5 text-red-400 shrink-0" />}
          {isLevel && !calc.isOverweight && (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          {isLevel && calc.isOverweight && (
            <AlertOctagon className="w-5 h-5 text-red-400 shrink-0" />
          )}
          <div>
            <div className="font-mono text-xs font-bold text-white">
              {isTailDown
                ? 'AFT CG LIMIT EXCEEDED – TAIL-DOWN CONDITION'
                : isNoseDown
                  ? 'FORWARD CG LIMIT EXCEEDED – NOSE-DOWN CONDITION'
                  : calc.isOverweight
                    ? `MAXIMUM GROSS WEIGHT EXCEEDED (+${calc.overweightAmount.toFixed(1)} LBS)`
                    : 'WEIGHT AND BALANCE WITHIN LIMITS'}
            </div>
            <div className="font-mono text-[11px] opacity-90 tabular-nums mt-0.5">
              CG: {calc.cg.toFixed(2)} in (Limits: {calc.activeForwardCgLimit.toFixed(2)}&quot; –{' '}
              {calc.aftCgLimit.toFixed(2)}&quot;) · Attitude:{' '}
              {calc.pitchDegrees > 0
                ? `+${calc.pitchDegrees.toFixed(1)}° Nose-Up / Tail-Down`
                : calc.pitchDegrees < 0
                  ? `${calc.pitchDegrees.toFixed(1)}° Nose-Down / Tail-Up`
                  : '0.0° Level'}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Pitch Horizon Gauge + 4 Scenarios */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Live Attitude Tendency Gauge */}
        <div className="lg:col-span-4 bg-[#151515] border border-[#333333] rounded-md p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-gray-300 mb-3 flex items-center justify-between">
              <span>Lateral Axis Pitch Tendency</span>
              <span className="font-mono text-blue-400 tabular-nums">
                {calc.pitchDegrees >= 0 ? '+' : ''}
                {calc.pitchDegrees.toFixed(1)}°
              </span>
            </div>

            <div className="relative h-44 bg-[#0B0B0B] border border-[#2D2D2D] rounded flex items-center justify-center overflow-hidden">
              <svg viewBox="0 0 260 150" className="w-full h-full">
                {/* Level horizon line */}
                <line
                  x1="20"
                  y1="75"
                  x2="240"
                  y2="75"
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
                {/* Degree arc ticks */}
                <text x="16" y="78" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono, monospace">
                  0°
                </text>
                <text x="232" y="34" fill="#64748B" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                  UP
                </text>
                <text x="228" y="124" fill="#64748B" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                  DN
                </text>

                {/* Rotating miniature C152 attitude bar (nose left) */}
                <g
                  transform={`rotate(${calc.pitchDegrees}, 130, 75)`}
                  style={{ transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                >
                  {/* Fuselage datum axis */}
                  <line
                    x1="46"
                    y1="75"
                    x2="214"
                    y2="75"
                    stroke={isTailDown || isNoseDown ? '#EF4444' : '#22C55E'}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Nose indicator (Left) */}
                  <polygon
                    points="36,75 50,69 50,81"
                    fill={isTailDown || isNoseDown ? '#EF4444' : '#22C55E'}
                  />
                  {/* Tail fin indicator (Right) */}
                  <polygon
                    points="214,75 202,52 216,52"
                    fill="#94A3B8"
                  />
                  <circle cx="130" cy="75" r="4.5" fill="#FFFFFF" />
                </g>
              </svg>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-gray-400 leading-relaxed border-t border-[#262626] pt-3">
            The displayed attitude is an educational illustration of pitching tendency, not a prediction of actual in-flight pitch angle.
          </p>
        </div>

        {/* 4 Interactive Scenario Cards */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scenarios.map((sc) => (
            <div
              key={sc.code}
              className={`rounded-md border p-4 flex flex-col justify-between transition-colors ${
                sc.active
                  ? sc.accent === 'green'
                    ? 'bg-emerald-950/35 border-emerald-500/70'
                    : 'bg-red-950/35 border-red-500/70'
                  : 'bg-[#151515] border-[#333333]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-mono text-gray-400">{sc.code}</span>
                  {sc.active && (
                    <span
                      className={`text-[11px] font-mono font-bold ${
                        sc.accent === 'green' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      ACTIVE CONDITION
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-white">{sc.title}</h3>
                <div
                  className={`mt-1.5 text-[11px] font-mono font-semibold ${
                    sc.accent === 'green' ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {sc.bannerText}
                </div>
                <p className="mt-2 text-xs text-gray-400 leading-relaxed">{sc.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onApplyPreset(getPreset(sc.presetId))}
                className="mt-3 w-full py-2 px-3 rounded border border-[#3B3B3B] bg-[#202020] hover:bg-[#2B2B2B] text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <Minus className="w-3 h-3 text-blue-400" />
                Simulate {sc.code}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
