import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  AircraftSpecs,
  LoadingPreset,
  PresetId,
  WeightBalanceCalculations,
} from '../types/aircraft';
import { LOADING_PRESETS } from '../utils/weightBalance';

interface TelemetryDashboardProps {
  calc: WeightBalanceCalculations;
  specs: AircraftSpecs;
  activePreset: PresetId | null;
  onApplyPreset: (preset: LoadingPreset) => void;
  onResetAll: () => void;
}

export const TelemetryDashboard: React.FC<TelemetryDashboardProps> = ({
  calc,
  specs,
  activePreset,
  onApplyPreset,
  onResetAll,
}) => {
  const statusBannerStyle =
    calc.statusLevel === 'red'
      ? 'bg-red-950/70 border-red-500/60 text-red-200'
      : calc.statusLevel === 'yellow'
        ? 'bg-amber-950/60 border-amber-500/60 text-amber-200'
        : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200';

  const weightPercent = Math.min(115, (calc.totalWeight / specs.maxGrossWeight) * 100);

  return (
    <div className="space-y-5">
      {/* Live Status & Warning Notification Banner */}
      <div className={`border rounded-lg p-4 ${statusBannerStyle}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {calc.statusLevel === 'red' && (
              <OctagonAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            )}
            {calc.statusLevel === 'yellow' && (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            )}
            {calc.statusLevel === 'green' && (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-mono text-sm font-bold tracking-wide text-white">
                {calc.statusHeadline}
              </div>
              {calc.warnings.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-xs">
                  {calc.warnings.map((w, i) => (
                    <li key={i} className="font-medium">
                      • {w}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs opacity-90">
                  Total weight ({calc.totalWeight.toFixed(1)} lbs) and CG ({calc.cg.toFixed(2)} in) are inside the approved {specs.model} envelope.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <div>
              <div className="text-[10px] opacity-75">TOTAL WEIGHT</div>
              <div className="text-base font-bold text-white">
                {calc.totalWeight.toFixed(1)} / {specs.maxGrossWeight} lbs
              </div>
            </div>
            <div>
              <div className="text-[10px] opacity-75">CENTER OF GRAVITY</div>
              <div className="text-base font-bold text-white">{calc.cg.toFixed(2)} in</div>
            </div>
          </div>
        </div>

        {/* Gross Weight Capacity Bar */}
        <div className="mt-3 pt-2.5 border-t border-white/10">
          <div className="flex justify-between text-[11px] font-mono mb-1">
            <span>Gross Weight Utilization</span>
            <span className="tabular-nums">
              {((calc.totalWeight / specs.maxGrossWeight) * 100).toFixed(1)}%
              {calc.isOverweight && ` (+${calc.overweightAmount.toFixed(1)} lbs OVER)`}
            </span>
          </div>
          <div className="w-full h-2 bg-black/50 rounded-xs overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                calc.isOverweight
                  ? 'bg-red-500'
                  : calc.isApproachingWeight
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(100, weightPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Loading Presets & Testing */}
      <div className="bg-[#202020] border border-[#333333] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-wide text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-400" />
              Loading Presets and Testing
            </h2>
            <p className="text-xs text-gray-400">
              One-click scenario presets to verify Weight &amp; Balance limits and aircraft pitch response
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAll}
            className="px-3.5 py-2 rounded border border-[#3E3E3E] bg-[#151515] hover:bg-[#2A2A2A] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
            Reset All
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {LOADING_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`text-left p-3 rounded-md border transition-colors ${
                  isActive
                    ? 'bg-blue-950/50 border-blue-500 text-white'
                    : 'bg-[#151515] border-[#333333] hover:border-[#555555] text-gray-200'
                }`}
              >
                <div className="text-xs font-semibold text-white">{preset.name}</div>
                <div className="text-[11px] text-gray-400 mt-1 leading-snug">
                  {preset.shortDescription}
                </div>
                <div className="text-[11px] font-mono text-blue-400 mt-1.5">
                  {preset.expectedOutcome}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Weight & Moment Calculation Breakdown */}
      <div className="bg-[#202020] border border-[#333333] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-wide text-white">
              Live Weight &amp; Balance Calculations
            </h2>
            <p className="text-xs text-gray-400">
              Moment = Weight × Arm · CG = Total Moment ÷ Total Weight
            </p>
          </div>
          <div className="text-xs font-mono text-gray-400">
            {specs.model} · {specs.registration}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="bg-[#151515] border border-[#333333] rounded p-3">
            <div className="text-[11px] text-gray-400">Basic Empty Weight</div>
            <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
              {calc.basicEmptyWeight.toFixed(1)} lbs
            </div>
          </div>
          <div className="bg-[#151515] border border-[#333333] rounded p-3">
            <div className="text-[11px] text-gray-400">Total Payload</div>
            <div className="font-mono text-base font-bold text-blue-400 tabular-nums mt-0.5">
              {calc.totalPayload.toFixed(1)} lbs
            </div>
          </div>
          <div className="bg-[#151515] border border-[#333333] rounded p-3">
            <div className="text-[11px] text-gray-400">Zero Fuel Weight</div>
            <div className="font-mono text-base font-bold text-white tabular-nums mt-0.5">
              {calc.zeroFuelWeight.toFixed(1)} lbs
            </div>
          </div>
          <div className="bg-[#151515] border border-[#333333] rounded p-3">
            <div className="text-[11px] text-gray-400">Total Aircraft Weight</div>
            <div
              className={`font-mono text-base font-bold tabular-nums mt-0.5 ${
                calc.isOverweight ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {calc.totalWeight.toFixed(1)} lbs
            </div>
          </div>
        </div>

        {/* Station-by-Station Moment Table */}
        <div className="overflow-x-auto border border-[#333333] rounded-md">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#151515] border-b border-[#333333] text-gray-400 font-mono">
              <tr>
                <th className="py-2.5 px-3 font-medium">Loading Station</th>
                <th className="py-2.5 px-3 text-right font-medium">Weight (lbs)</th>
                <th className="py-2.5 px-3 text-right font-medium">Arm (in)</th>
                <th className="py-2.5 px-3 text-right font-medium">Moment (lb-in)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A] bg-[#171717]">
              {calc.stations
                .filter((s) => s.enabled)
                .map((s) => (
                  <tr key={s.id} className="hover:bg-[#1F1F1F]">
                    <td className="py-2 px-3 text-gray-200 font-medium">{s.label}</td>
                    <td className="py-2 px-3 text-right font-mono text-white tabular-nums">
                      {s.weight.toFixed(1)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-gray-300 tabular-nums">
                      {s.arm.toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-blue-300 tabular-nums">
                      {s.moment.toFixed(1)}
                    </td>
                  </tr>
                ))}
            </tbody>
            <tfoot className="bg-[#151515] border-t border-[#333333] font-mono">
              <tr>
                <td className="py-2.5 px-3 font-bold text-white">Total Aircraft (Takeoff)</td>
                <td className="py-2.5 px-3 text-right font-bold text-white tabular-nums">
                  {calc.totalWeight.toFixed(1)} lbs
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-emerald-400 tabular-nums">
                  {calc.cg.toFixed(2)} in
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-blue-400 tabular-nums">
                  {calc.totalMoment.toFixed(1)} lb-in
                </td>
              </tr>
              <tr className="border-t border-[#262626] text-[11px] text-gray-400">
                <td className="py-2 px-3">Approved Limits</td>
                <td className="py-2 px-3 text-right tabular-nums">
                  Max {specs.maxGrossWeight} lbs
                </td>
                <td className="py-2 px-3 text-right tabular-nums" colSpan={2}>
                  Fwd {calc.activeForwardCgLimit.toFixed(2)}&quot; – Aft {calc.aftCgLimit.toFixed(2)}&quot;
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
