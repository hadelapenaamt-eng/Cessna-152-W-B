import React, { useState } from 'react';
import { RotateCcw, ShieldCheck, Info, AlertCircle } from 'lucide-react';
import { AircraftSpecs } from '../types/aircraft';
import { DEFAULT_CESSNA_152_SPECS, FUEL_LBS_PER_GALLON } from '../utils/weightBalance';

interface AircraftSpecsEditorProps {
  specs: AircraftSpecs;
  onUpdateSpecs: (patch: Partial<AircraftSpecs>) => void;
  onRestoreDefaultSpecs: () => void;
}

export const AircraftSpecsEditor: React.FC<AircraftSpecsEditorProps> = ({
  specs,
  onUpdateSpecs,
  onRestoreDefaultSpecs,
}) => {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateNumeric = (
    field: keyof AircraftSpecs,
    raw: string,
    min: number,
    max: number,
    label: string
  ) => {
    const num = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(num)) {
      setErrors((prev) => ({ ...prev, [field]: `${label} must be a valid number.` }));
      return;
    }
    if (num < min || num > max) {
      setErrors((prev) => ({
        ...prev,
        [field]: `${label} must be between ${min} and ${max}.`,
      }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });

    onUpdateSpecs({
      [field]: num,
      dataSourceType: 'verified',
    });
  };

  const bewArm =
    specs.basicEmptyWeight > 0 ? specs.basicEmptyMoment / specs.basicEmptyWeight : 0;

  return (
    <section
      id="aircraft-specs"
      className="bg-[#202020] border border-[#333333] rounded-lg p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-bold tracking-wide text-white">
              Aircraft Specifications
            </h2>
            <span
              className={`text-xs font-mono font-semibold px-2.5 py-0.5 rounded border ${
                specs.dataSourceType === 'sample'
                  ? 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                  : 'bg-blue-950/50 border-blue-500/40 text-blue-300'
              }`}
            >
              {specs.dataSourceType === 'sample'
                ? 'SAMPLE DEMONSTRATION DATA'
                : 'CUSTOM / VERIFIED POH DATA'}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Sample Cessna 152 POH/AFM reference configuration. Edit values below to match your aircraft&apos;s approved Weight &amp; Balance report and current Equipment List.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateSpecs({
                dataSourceType:
                  specs.dataSourceType === 'sample' ? 'verified' : 'sample',
              })
            }
            className="px-3 py-2 rounded border border-[#3B3B3B] bg-[#151515] hover:bg-[#2A2A2A] text-xs font-medium text-gray-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
            {specs.dataSourceType === 'sample'
              ? 'Mark as Verified POH'
              : 'Mark as Sample Data'}
          </button>

          <button
            type="button"
            onClick={() => {
              setErrors({});
              onRestoreDefaultSpecs();
            }}
            className="px-3 py-2 rounded border border-[#3B3B3B] bg-[#151515] hover:bg-[#2A2A2A] text-xs font-medium text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-gray-400" />
            Restore Sample Defaults
          </button>
        </div>
      </div>

      {/* Distinction Notice */}
      <div className="mb-5 bg-[#151515] border border-[#333333] rounded-md p-3.5 flex items-start gap-2.5 text-xs text-gray-300">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">POH/AFM Accuracy Notice:</strong> The preloaded figures ({DEFAULT_CESSNA_152_SPECS.basicEmptyWeight} lbs BEW, {DEFAULT_CESSNA_152_SPECS.basicEmptyMoment.toLocaleString()} lb-in moment, 31.00&quot;–32.65&quot; to 36.50&quot; CG envelope, 1,670 lbs max gross) represent a sample Cessna 152 demonstration profile. Always verify actual Basic Empty Weight, Moment, and installed stations from the specific aircraft&apos;s current POH/AFM and Equipment List before flight.
        </div>
      </div>

      {/* Validation Error Summary */}
      {Object.keys(errors).length > 0 && (
        <div className="mb-4 bg-red-950/50 border border-red-500/50 rounded-md p-3 text-xs text-red-300 space-y-1">
          {Object.values(errors).map((err, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {/* Editable Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">Aircraft Registration</label>
          <input
            type="text"
            value={specs.registration}
            onChange={(e) =>
              onUpdateSpecs({ registration: e.target.value.toUpperCase(), dataSourceType: 'verified' })
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">Aircraft Model</label>
          <input
            type="text"
            value={specs.model}
            onChange={(e) =>
              onUpdateSpecs({ model: e.target.value, dataSourceType: 'verified' })
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Basic Empty Weight (lbs)
          </label>
          <input
            type="number"
            min={500}
            max={2500}
            step={1}
            value={specs.basicEmptyWeight}
            onChange={(e) =>
              updateNumeric('basicEmptyWeight', e.target.value, 500, 2500, 'Basic Empty Weight')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
          <div className="text-[11px] font-mono text-gray-400 mt-1">
            Derived BEW Arm: {bewArm.toFixed(2)} in
          </div>
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Basic Empty Moment (lb-in)
          </label>
          <input
            type="number"
            min={10000}
            max={120000}
            step={10}
            value={specs.basicEmptyMoment}
            onChange={(e) =>
              updateNumeric('basicEmptyMoment', e.target.value, 10000, 120000, 'Basic Empty Moment')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Maximum Gross Weight (lbs)
          </label>
          <input
            type="number"
            min={1200}
            max={3000}
            step={1}
            value={specs.maxGrossWeight}
            onChange={(e) =>
              updateNumeric('maxGrossWeight', e.target.value, 1200, 3000, 'Maximum Gross Weight')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Fuel Capacity (lbs · {(specs.fuelCapacityLbs / FUEL_LBS_PER_GALLON).toFixed(1)} gal)
          </label>
          <input
            type="number"
            min={60}
            max={300}
            step={1}
            value={specs.fuelCapacityLbs}
            onChange={(e) =>
              updateNumeric('fuelCapacityLbs', e.target.value, 60, 300, 'Fuel Capacity')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">Fuel Loading Arm (in)</label>
          <input
            type="number"
            min={10}
            max={120}
            step={0.1}
            value={specs.fuelArm}
            onChange={(e) => updateNumeric('fuelArm', e.target.value, 10, 120, 'Fuel Arm')}
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">Pilot Loading Arm (in)</label>
          <input
            type="number"
            min={10}
            max={120}
            step={0.1}
            value={specs.pilotArm}
            onChange={(e) => updateNumeric('pilotArm', e.target.value, 10, 120, 'Pilot Arm')}
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Passenger Loading Arm (in)
          </label>
          <input
            type="number"
            min={10}
            max={120}
            step={0.1}
            value={specs.frontPassengerArm}
            onChange={(e) =>
              updateNumeric('frontPassengerArm', e.target.value, 10, 120, 'Passenger Arm')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">Baggage Loading Arm (in)</label>
          <input
            type="number"
            min={10}
            max={150}
            step={0.1}
            value={specs.baggageArm}
            onChange={(e) =>
              updateNumeric('baggageArm', e.target.value, 10, 150, 'Baggage Arm')
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Forward CG Limit @ ≤{specs.forwardCgInflectionWeight} lbs (in)
          </label>
          <input
            type="number"
            min={15}
            max={specs.aftCgLimit - 1}
            step={0.05}
            value={specs.forwardCgBase}
            onChange={(e) =>
              updateNumeric(
                'forwardCgBase',
                e.target.value,
                15,
                specs.aftCgLimit - 1,
                'Forward CG Base'
              )
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Forward CG Limit @ Max Gross (in)
          </label>
          <input
            type="number"
            min={15}
            max={specs.aftCgLimit - 0.5}
            step={0.05}
            value={specs.forwardCgMaxWeight}
            onChange={(e) =>
              updateNumeric(
                'forwardCgMaxWeight',
                e.target.value,
                15,
                specs.aftCgLimit - 0.5,
                'Forward CG at Max Gross'
              )
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="bg-[#151515] border border-[#333333] rounded p-3">
          <label className="block text-[11px] text-gray-400 mb-1">
            Approved Aft CG Limit (in)
          </label>
          <input
            type="number"
            min={specs.forwardCgMaxWeight + 0.5}
            max={70}
            step={0.05}
            value={specs.aftCgLimit}
            onChange={(e) =>
              updateNumeric(
                'aftCgLimit',
                e.target.value,
                specs.forwardCgMaxWeight + 0.5,
                70,
                'Aft CG Limit'
              )
            }
            className="w-full bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2.5 py-1.5 text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Rear Passenger Station Configuration Toggle */}
        <div className="bg-[#151515] border border-[#333333] rounded p-3 sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-white">
              Rear Passenger Station Support
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              Standard Cessna 152 is a 2-seat aircraft. Enable only if simulating an aircraft configuration equipped with an approved rear seat station.
            </div>
          </div>

          <div className="flex items-center gap-3">
            {specs.supportsRearPassenger && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-gray-400">Arm:</span>
                <input
                  type="number"
                  min={40}
                  max={110}
                  step={0.5}
                  value={specs.rearPassengerArm}
                  onChange={(e) =>
                    updateNumeric('rearPassengerArm', e.target.value, 40, 110, 'Rear Passenger Arm')
                  }
                  className="w-20 bg-[#0B0B0B] border border-[#3B3B3B] rounded px-2 py-1 text-xs font-mono text-white tabular-nums"
                />
                <span className="text-[11px] text-gray-400">in</span>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                onUpdateSpecs({
                  supportsRearPassenger: !specs.supportsRearPassenger,
                  dataSourceType: 'verified',
                })
              }
              className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                specs.supportsRearPassenger
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-[#202020] border-[#3B3B3B] text-gray-300 hover:text-white'
              }`}
            >
              {specs.supportsRearPassenger ? 'Enabled (Active)' : 'Disabled (2-Seat Standard)'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
