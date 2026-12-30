import React from 'react';
import { Printer, Download, FileSpreadsheet } from 'lucide-react';
import { AircraftSpecs, WeightBalanceCalculations } from '../types/aircraft';

interface WeightBalanceReportProps {
  calc: WeightBalanceCalculations;
  specs: AircraftSpecs;
}

export const WeightBalanceReport: React.FC<WeightBalanceReportProps> = ({ calc, specs }) => {
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTxt = () => {
    const timestamp = new Date().toISOString();
    const lines: string[] = [
      '========================================================================',
      'AIRCRAFT WEIGHT AND BALANCE ENGINEERING REPORT',
      '========================================================================',
      `Generated:            ${timestamp}`,
      `Aircraft Model:       ${specs.model}`,
      `Registration:         ${specs.registration}`,
      `Data Reference:       ${specs.dataSourceType === 'sample' ? 'Sample Cessna 152 POH Reference Data' : 'Custom / Verified Aircraft POH Data'}`,
      '------------------------------------------------------------------------',
      'SUMMARY',
      '------------------------------------------------------------------------',
      `Basic Empty Weight:   ${calc.basicEmptyWeight.toFixed(1)} lbs`,
      `Total Added Weight:   ${calc.totalAddedWeight.toFixed(1)} lbs`,
      `Zero Fuel Weight:     ${calc.zeroFuelWeight.toFixed(1)} lbs (ZFW CG: ${calc.zeroFuelCg.toFixed(2)} in)`,
      `Total Aircraft Wt:    ${calc.totalWeight.toFixed(1)} lbs`,
      `Maximum Gross Weight: ${specs.maxGrossWeight.toFixed(1)} lbs`,
      `Total Moment:         ${calc.totalMoment.toFixed(1)} lb-in`,
      `Calculated CG:        ${calc.cg.toFixed(2)} in aft of datum`,
      `Forward CG Limit:     ${calc.activeForwardCgLimit.toFixed(2)} in`,
      `Aft CG Limit:         ${calc.aftCgLimit.toFixed(2)} in`,
      `Weight & CG Status:   ${calc.statusHeadline}`,
      `Attitude Simulation:  ${calc.attitudeCondition} (${calc.pitchDegrees.toFixed(1)} deg)`,
      '------------------------------------------------------------------------',
      'LOADING STATION BREAKDOWN',
      '------------------------------------------------------------------------',
      'Station                               Weight (lbs)    Arm (in)    Moment (lb-in)',
      ...calc.stations
        .filter((s) => s.enabled)
        .map(
          (s) =>
            `${s.label.padEnd(36)} ${s.weight.toFixed(1).padStart(12)} ${s.arm
              .toFixed(2)
              .padStart(11)} ${s.moment.toFixed(1).padStart(16)}`
        ),
      '------------------------------------------------------------------------',
      `${'TOTAL AIRCRAFT (TAKEOFF)'.padEnd(36)} ${calc.totalWeight
        .toFixed(1)
        .padStart(12)} ${calc.cg.toFixed(2).padStart(11)} ${calc.totalMoment
        .toFixed(1)
        .padStart(16)}`,
      '========================================================================',
    ];

    if (calc.warnings.length > 0) {
      lines.push('ACTIVE WARNINGS:');
      calc.warnings.forEach((w) => lines.push(` - ${w}`));
      lines.push('========================================================================');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${specs.registration || 'C152'}_Weight_Balance_Report.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const header = 'Station,Weight_lbs,Arm_in,Moment_lb_in';
    const rows = calc.stations
      .filter((s) => s.enabled)
      .map(
        (s) =>
          `"${s.label.replace(/"/g, '""')}",${s.weight.toFixed(1)},${s.arm.toFixed(2)},${s.moment.toFixed(1)}`
      );
    rows.push(
      `"TOTAL AIRCRAFT",${calc.totalWeight.toFixed(1)},${calc.cg.toFixed(2)},${calc.totalMoment.toFixed(1)}`
    );
    rows.push('');
    rows.push(`"Aircraft","${specs.model} (${specs.registration})","",""`);
    rows.push(`"Status","${calc.statusHeadline}","",""`);
    rows.push(
      `"Limits","Max ${specs.maxGrossWeight} lbs","Fwd ${calc.activeForwardCgLimit.toFixed(2)} in","Aft ${calc.aftCgLimit.toFixed(2)} in"`
    );

    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${specs.registration || 'C152'}_Weight_Balance_Manifest.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="wb-report"
      className="print-only-report bg-[#202020] border border-[#333333] rounded-lg p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-white">
            Weight and Balance Report
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Official load manifest summary generated in real time from active station weights and aircraft specifications
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded border border-[#3B3B3B] bg-[#151515] hover:bg-[#2B2B2B] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            Print Report
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-3.5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download Report (.txt)
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 rounded border border-[#3B3B3B] bg-[#151515] hover:bg-[#2B2B2B] text-xs font-semibold text-gray-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Report Metadata Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-5">
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Model &amp; Registration</div>
          <div className="font-mono text-sm font-bold text-white mt-0.5">
            {specs.model} · {specs.registration}
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Basic Empty Weight</div>
          <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
            {calc.basicEmptyWeight.toFixed(1)} lbs
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Total Added Weight</div>
          <div className="font-mono text-sm font-bold text-blue-400 tabular-nums mt-0.5">
            {calc.totalAddedWeight.toFixed(1)} lbs
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Total Aircraft Weight</div>
          <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
            {calc.totalWeight.toFixed(1)} / {specs.maxGrossWeight} lbs
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Total Moment</div>
          <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
            {calc.totalMoment.toFixed(1)} lb-in
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Calculated CG</div>
          <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
            {calc.cg.toFixed(2)} in
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Forward CG Limit</div>
          <div className="font-mono text-sm font-bold text-blue-400 tabular-nums mt-0.5">
            {calc.activeForwardCgLimit.toFixed(2)} in
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <div className="text-[11px] text-gray-400">Aft CG Limit</div>
          <div className="font-mono text-sm font-bold text-amber-400 tabular-nums mt-0.5">
            {calc.aftCgLimit.toFixed(2)} in
          </div>
        </div>
        <div className="bg-[#151515] border border-[#333333] rounded p-3 sm:col-span-2 lg:col-span-2">
          <div className="text-[11px] text-gray-400">Weight and CG Status</div>
          <div
            className={`font-mono text-xs font-bold mt-1 ${
              calc.statusLevel === 'red'
                ? 'text-red-400'
                : calc.statusLevel === 'yellow'
                  ? 'text-amber-300'
                  : 'text-emerald-400'
            }`}
          >
            {calc.statusHeadline}
          </div>
        </div>
      </div>

      {/* Breakdown Table */}
      <div className="overflow-x-auto border border-[#333333] rounded-md">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#151515] border-b border-[#333333] text-gray-400 font-mono">
            <tr>
              <th className="py-2.5 px-3">Station</th>
              <th className="py-2.5 px-3 text-right">Weight (lbs)</th>
              <th className="py-2.5 px-3 text-right">Arm (in)</th>
              <th className="py-2.5 px-3 text-right">Moment (lb-in)</th>
              <th className="py-2.5 px-3 text-right">% of Total Wt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A2A2A] bg-[#171717]">
            {calc.stations
              .filter((s) => s.enabled)
              .map((s) => (
                <tr key={s.id}>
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
                  <td className="py-2 px-3 text-right font-mono text-gray-400 tabular-nums">
                    {calc.totalWeight > 0
                      ? ((s.weight / calc.totalWeight) * 100).toFixed(1)
                      : '0.0'}
                    %
                  </td>
                </tr>
              ))}
          </tbody>
          <tfoot className="bg-[#151515] border-t border-[#333333] font-mono">
            <tr>
              <td className="py-2.5 px-3 font-bold text-white">Total Aircraft Condition</td>
              <td className="py-2.5 px-3 text-right font-bold text-white tabular-nums">
                {calc.totalWeight.toFixed(1)} lbs
              </td>
              <td className="py-2.5 px-3 text-right font-bold text-white tabular-nums">
                {calc.cg.toFixed(2)} in
              </td>
              <td className="py-2.5 px-3 text-right font-bold text-blue-400 tabular-nums">
                {calc.totalMoment.toFixed(1)} lb-in
              </td>
              <td className="py-2.5 px-3 text-right font-bold text-gray-300 tabular-nums">
                100.0%
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
};
