import React, { useState } from 'react';
import { X, MapPin, AlertCircle } from 'lucide-react';
import { AircraftSpecs, LoadingState, WeightBalanceCalculations } from '../types/aircraft';
import {
  BAGGAGE_AREA1_STRUCTURAL_MAX_LBS,
  FUEL_LBS_PER_GALLON,
  MOVABLE_STATIONS,
  SEAT_POSITION_OPTIONS,
} from '../utils/weightBalance';

interface LoadingStationsPanelProps {
  loading: LoadingState;
  specs: AircraftSpecs;
  calc: WeightBalanceCalculations;
  highlightedStation: string | null;
  onUpdateLoading: (patch: Partial<LoadingState>) => void;
  onUpdateSpecs: (patch: Partial<AircraftSpecs>) => void;
}

interface StationRowConfig {
  id: keyof Pick<
    LoadingState,
    | 'pilotWeight'
    | 'frontPassengerWeight'
    | 'rearPassengerWeight'
    | 'fuelWeight'
    | 'baggageWeight'
    | 'additionalEquipmentWeight'
    | 'otherCargoWeight'
  >;
  stationKey: string;
  label: string;
  sublabel: string;
  arm: number;
  maxSlider: number;
  hardMax: number;
  color: string;
  movableArmField?: 'additionalEquipmentArm' | 'otherCargoArm';
  seatArmField?: 'pilotArm' | 'frontPassengerArm';
  enabled: boolean;
  disabledNote?: string;
}

export const LoadingStationsPanel: React.FC<LoadingStationsPanelProps> = ({
  loading,
  specs,
  calc,
  highlightedStation,
  onUpdateLoading,
  onUpdateSpecs,
}) => {
  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  const rows: StationRowConfig[] = [
    {
      id: 'pilotWeight',
      stationKey: 'pilot',
      label: '1. Pilot',
      sublabel: 'Front Left Seat (POH Track 33.0" – 41.0")',
      arm: specs.pilotArm,
      maxSlider: 320,
      hardMax: 450,
      color: '#3B82F6',
      seatArmField: 'pilotArm',
      enabled: true,
    },
    {
      id: 'frontPassengerWeight',
      stationKey: 'frontPassenger',
      label: '2. Front Passenger',
      sublabel: 'Front Right Seat (POH Track 33.0" – 41.0")',
      arm: specs.frontPassengerArm,
      maxSlider: 320,
      hardMax: 450,
      color: '#60A5FA',
      seatArmField: 'frontPassengerArm',
      enabled: true,
    },
    {
      id: 'rearPassengerWeight',
      stationKey: 'rearPassenger',
      label: '3. Rear Passenger',
      sublabel: 'Optional Rear Station',
      arm: specs.rearPassengerArm,
      maxSlider: 250,
      hardMax: 350,
      color: '#818CF8',
      enabled: specs.supportsRearPassenger,
      disabledNote:
        'Not installed on standard 2-seat Cessna 152. Enable in Aircraft Specifications if your configuration supports a rear station.',
    },
    {
      id: 'fuelWeight',
      stationKey: 'fuel',
      label: '4. Fuel',
      sublabel: `${(loading.fuelWeight / FUEL_LBS_PER_GALLON).toFixed(1)} US gal @ 6.0 lb/gal (Max ${specs.fuelCapacityLbs} lbs)`,
      arm: specs.fuelArm,
      maxSlider: Math.max(147, specs.fuelCapacityLbs),
      hardMax: Math.max(250, specs.fuelCapacityLbs + 50),
      color: '#F59E0B',
      enabled: true,
    },
    {
      id: 'baggageWeight',
      stationKey: 'baggage',
      label: '5. Baggage Compartment',
      sublabel: `Area 1 Aft of Seats (POH Max ${BAGGAGE_AREA1_STRUCTURAL_MAX_LBS} lbs)`,
      arm: specs.baggageArm,
      maxSlider: 280,
      hardMax: 350,
      color: '#10B981',
      enabled: true,
    },
    {
      id: 'additionalEquipmentWeight',
      stationKey: 'additionalEquipment',
      label: '6. Additional Equipment',
      sublabel: 'Movable avionics / calibration / gear load',
      arm: loading.additionalEquipmentArm,
      maxSlider: 220,
      hardMax: 350,
      color: '#06B6D4',
      movableArmField: 'additionalEquipmentArm',
      enabled: true,
    },
    {
      id: 'otherCargoWeight',
      stationKey: 'otherCargo',
      label: '7. Other Cargo',
      sublabel: 'Movable maintenance tools / cargo load',
      arm: loading.otherCargoArm,
      maxSlider: 220,
      hardMax: 350,
      color: '#A855F7',
      movableArmField: 'otherCargoArm',
      enabled: true,
    },
  ];

  const handleNumberChange = (row: StationRowConfig, raw: string) => {
    setDraftInputs((prev) => ({ ...prev, [row.id]: raw }));

    if (raw.trim() === '') {
      setInputErrors((prev) => ({
        ...prev,
        [row.id]: 'Enter a weight value (0 or greater).',
      }));
      return;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setInputErrors((prev) => ({
        ...prev,
        [row.id]: 'Invalid numeric input.',
      }));
      return;
    }
    if (parsed < 0) {
      setInputErrors((prev) => ({
        ...prev,
        [row.id]: 'Negative weight is not permitted.',
      }));
      return;
    }
    if (parsed > row.hardMax) {
      setInputErrors((prev) => ({
        ...prev,
        [row.id]: `Exceeds station input limit (${row.hardMax} lbs max).`,
      }));
      return;
    }

    setInputErrors((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
    onUpdateLoading({ [row.id]: parsed });
  };

  const handleBlur = (row: StationRowConfig) => {
    setDraftInputs((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
    setInputErrors((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
  };

  const handleSliderChange = (row: StationRowConfig, val: number) => {
    setDraftInputs((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
    setInputErrors((prev) => {
      const copy = { ...prev };
      delete copy[row.id];
      return copy;
    });
    onUpdateLoading({ [row.id]: val });
  };

  return (
    <div className="bg-[#202020] border border-[#333333] rounded-lg p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-wide text-white">
            Aircraft Loading Stations
          </h2>
          <p className="text-xs text-gray-400">
            Adjust station weights in lbs or relocate movable equipment &amp; cargo arms
          </p>
        </div>
        <div className="text-xs font-mono text-gray-300 tabular-nums">
          Added Payload: <strong className="text-white">{calc.totalAddedWeight.toFixed(1)} lbs</strong>
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((row) => {
          const weightVal = loading[row.id];
          const momentVal = row.enabled ? weightVal * row.arm : 0;
          const isHighlighted = highlightedStation === row.stationKey;
          const displayValue =
            draftInputs[row.id] !== undefined ? draftInputs[row.id] : String(weightVal);
          const errorMsg = inputErrors[row.id];

          const isFuelOver = row.id === 'fuelWeight' && weightVal > specs.fuelCapacityLbs + 0.001;
          const isBagOver =
            row.id === 'baggageWeight' && weightVal > BAGGAGE_AREA1_STRUCTURAL_MAX_LBS + 0.001;

          return (
            <div
              key={row.id}
              className={`rounded-md border p-3.5 transition-colors ${
                !row.enabled
                  ? 'bg-[#151515]/60 border-[#2A2A2A] opacity-65'
                  : isHighlighted
                    ? 'bg-[#19202B] border-blue-500/70'
                    : 'bg-[#151515] border-[#333333]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs mt-1.5 shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  <div>
                    <div className="text-sm font-semibold text-white leading-tight">
                      {row.label}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">{row.sublabel}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                  <span className="text-gray-400">
                    ARM <strong className="text-gray-200">{row.arm.toFixed(1)}&quot;</strong>
                  </span>
                  <span className="text-[#444]">·</span>
                  <span className="text-gray-400">
                    MOM <strong className="text-blue-400">{momentVal.toFixed(0)}</strong> lb-in
                  </span>
                </div>
              </div>

              {!row.enabled ? (
                <p className="text-xs text-gray-400 mt-2">{row.disabledNote}</p>
              ) : (
                <>
                  <div className="flex items-center gap-3 mt-2.5">
                    <input
                      type="range"
                      min={0}
                      max={row.maxSlider}
                      step={1}
                      value={Math.min(row.maxSlider, weightVal)}
                      aria-label={`${row.label} weight slider`}
                      onChange={(e) => handleSliderChange(row, Number(e.target.value))}
                      className="aviation-slider flex-1"
                    />

                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={row.hardMax}
                        step={1}
                        value={displayValue}
                        aria-label={`${row.label} weight in pounds`}
                        onChange={(e) => handleNumberChange(row, e.target.value)}
                        onBlur={() => handleBlur(row)}
                        className={`w-20 bg-[#0B0B0B] border rounded px-2 py-1 text-right text-sm font-mono text-white tabular-nums focus:outline-none focus:border-blue-500 ${
                          errorMsg ? 'border-red-500' : 'border-[#3B3B3B]'
                        }`}
                      />
                      <span className="text-xs font-mono text-gray-400 w-6">lbs</span>

                      <button
                        type="button"
                        disabled={weightVal === 0}
                        onClick={() => handleSliderChange(row, 0)}
                        title={`Remove ${row.label} load`}
                        className="p-1.5 rounded border border-[#333333] bg-[#202020] text-gray-300 hover:text-white hover:border-[#555] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Front Seat Track Arm Selector (POH 33.0" - 41.0" range) */}
                  {row.seatArmField && (
                    <div className="mt-3 pt-2.5 border-t border-[#262626] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        Seat Track:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {SEAT_POSITION_OPTIONS.map((opt) => {
                          const active = Math.abs(row.arm - opt.arm) < 0.1;
                          return (
                            <button
                              key={opt.arm}
                              type="button"
                              title={opt.note}
                              onClick={() =>
                                onUpdateSpecs({ [row.seatArmField!]: opt.arm })
                              }
                              className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-[#202020] text-gray-300 hover:bg-[#2C2C2C]'
                              }`}
                            >
                              {opt.label} ({opt.arm}&quot;)
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Movable Station Position Selector */}
                  {row.movableArmField && (
                    <div className="mt-3 pt-2.5 border-t border-[#262626] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        Station Position:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {MOVABLE_STATIONS.map((st) => {
                          const active = Math.abs(row.arm - st.arm) < 0.1;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                onUpdateLoading({ [row.movableArmField!]: st.arm })
                              }
                              className={`px-2 py-1 text-[11px] font-mono rounded transition-colors whitespace-nowrap shrink-0 ${
                                active
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-[#202020] text-gray-300 hover:bg-[#2C2C2C]'
                              }`}
                            >
                              {st.shortLabel} ({st.arm}&quot;)
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Inline Validation & Station Limit Advisories */}
                  {errorMsg && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}
                  {!errorMsg && isFuelOver && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-300">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Exceeds configured usable fuel tank capacity ({specs.fuelCapacityLbs} lbs).
                      </span>
                    </div>
                  )}
                  {!errorMsg && isBagOver && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-300">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Exceeds POH Baggage Area 1 structural max ({BAGGAGE_AREA1_STRUCTURAL_MAX_LBS} lbs).
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
