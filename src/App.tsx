import { useMemo, useState } from 'react';
import { Box, Layers, Columns2, RotateCcw } from 'lucide-react';
import {
  AircraftSpecs,
  LoadingPreset,
  LoadingState,
  PresetId,
} from './types/aircraft';
import {
  calculateWeightAndBalance,
  DEFAULT_CESSNA_152_SPECS,
  DEFAULT_LOADING_STATE,
} from './utils/weightBalance';
import { Cessna3DView } from './components/Cessna3DView';
import { Cessna2DSideView } from './components/Cessna2DSideView';
import { LoadingStationsPanel } from './components/LoadingStationsPanel';
import { TelemetryDashboard } from './components/TelemetryDashboard';
import { CGEnvelopeChart } from './components/CGEnvelopeChart';
import { AttitudeSimulationSection } from './components/AttitudeSimulationSection';
import { AircraftSpecsEditor } from './components/AircraftSpecsEditor';
import { WeightBalanceReport } from './components/WeightBalanceReport';
import { UserInstructions } from './components/UserInstructions';

type AircraftViewMode = '3d' | '2d' | 'dual';

export default function App() {
  const [specs, setSpecs] = useState<AircraftSpecs>(DEFAULT_CESSNA_152_SPECS);
  const [loading, setLoading] = useState<LoadingState>(DEFAULT_LOADING_STATE);
  const [activePreset, setActivePreset] = useState<PresetId | null>('normal');
  const [viewMode, setViewMode] = useState<AircraftViewMode>('3d');
  const [highlightedStation, setHighlightedStation] = useState<string | null>(null);

  const calc = useMemo(
    () => calculateWeightAndBalance(loading, specs),
    [loading, specs]
  );

  const handleUpdateLoading = (patch: Partial<LoadingState>) => {
    setActivePreset(null);
    setLoading((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateSpecs = (patch: Partial<AircraftSpecs>) => {
    setSpecs((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (preset: LoadingPreset) => {
    setActivePreset(preset.id);
    setLoading({ ...preset.loading });
    if (
      specs.dataSourceType === 'sample' &&
      (preset.id === 'normal' || preset.id === 'heavy_pax' || preset.id === 'forward_cg')
    ) {
      setSpecs((prev) => ({
        ...prev,
        pilotArm: DEFAULT_CESSNA_152_SPECS.pilotArm,
        frontPassengerArm: DEFAULT_CESSNA_152_SPECS.frontPassengerArm,
      }));
    }
  };

  const handleResetAll = () => {
    setSpecs(DEFAULT_CESSNA_152_SPECS);
    setLoading(DEFAULT_LOADING_STATE);
    setActivePreset('normal');
    setHighlightedStation(null);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white flex flex-col">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="no-print sticky top-0 z-30 bg-[#0B0B0B]/95 border-b border-[#333333]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <a
            href="#simulator-stage"
            className="font-display text-xl sm:text-2xl font-bold tracking-wide text-white whitespace-nowrap shrink-0"
          >
            Cessna 152 W&amp;B Simulator
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-300">
            <a
              href="#simulator-stage"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Simulator
            </a>
            <a
              href="#cg-envelope"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Envelope
            </a>
            <a
              href="#attitude-simulation"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Attitude
            </a>
            <a
              href="#aircraft-specs"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Specs
            </a>
            <a
              href="#wb-report"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Report
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="px-4 py-2 rounded bg-[#202020] hover:bg-[#2C2C2C] border border-[#3B3B3B] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
              Reset All
            </button>
          </div>
        </div>
      </header>

      {/* Main Engineering Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Intro Strip & Key Aircraft Identity */}
        <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-[#242424] pb-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-white text-balance">
              Cessna 152 Interactive Weight and Balance Simulator
            </h1>
            <p className="text-sm text-gray-400 mt-1 max-w-3xl">
              Engineering &amp; Aircraft Maintenance Technology training simulator. Adjust station loads in real time to observe moment calculations, CG envelope position, and physical lateral-axis pitch attitude.
            </p>
          </div>
          <div className="text-xs font-mono text-gray-400 flex items-center gap-2">
            <span>{specs.model}</span>
            <span aria-hidden="true">·</span>
            <span className="text-gray-200">{specs.registration}</span>
            <span aria-hidden="true">·</span>
            <span>
              {specs.dataSourceType === 'sample' ? 'Sample POH Config' : 'Verified POH Config'}
            </span>
          </div>
        </div>

        {/* Primary 2-Zone Interactive Stage + Loading Stations */}
        <section
          id="simulator-stage"
          className="no-print grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
        >
          {/* Left Dominant Aircraft Visualization & Telemetry Column */}
          <div className="xl:col-span-7 space-y-5">
            {/* Aircraft Viewport Toolbar */}
            <div className="bg-[#151515] border border-[#333333] rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 bg-[#0B0B0B] border border-[#2D2D2D] rounded p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === '3d'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-[#1E1E1E]'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  3D Aircraft View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('2d')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === '2d'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-[#1E1E1E]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  2D Side View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('dual')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === 'dual'
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-[#1E1E1E]'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  Dual View
                </button>
              </div>

              <div className="text-xs font-mono text-gray-300 tabular-nums">
                Pitch Attitude:{' '}
                <strong
                  className={
                    calc.attitudeCondition === 'LEVEL' ? 'text-emerald-400' : 'text-red-400'
                  }
                >
                  {calc.attitudeCondition === 'TAIL_DOWN'
                    ? `TAIL-DOWN (+${calc.pitchDegrees.toFixed(1)}°)`
                    : calc.attitudeCondition === 'NOSE_DOWN'
                      ? `NOSE-DOWN (${calc.pitchDegrees.toFixed(1)}°)`
                      : 'LEVEL (0.0°)'}
                </strong>
              </div>
            </div>

            {/* Active 3D / 2D / Dual Aircraft Viewport */}
            {viewMode === '3d' && (
              <Cessna3DView calc={calc} loading={loading} specs={specs} />
            )}
            {viewMode === '2d' && (
              <Cessna2DSideView
                calc={calc}
                loading={loading}
                specs={specs}
                onUpdateLoading={handleUpdateLoading}
                onSelectStation={(st) => setHighlightedStation(st)}
              />
            )}
            {viewMode === 'dual' && (
              <div className="space-y-4">
                <Cessna3DView calc={calc} loading={loading} specs={specs} />
                <Cessna2DSideView
                  calc={calc}
                  loading={loading}
                  specs={specs}
                  onUpdateLoading={handleUpdateLoading}
                  onSelectStation={(st) => setHighlightedStation(st)}
                />
              </div>
            )}

            {/* Telemetry Dashboard (Status Banner, Presets, Calculations Table) */}
            <TelemetryDashboard
              calc={calc}
              specs={specs}
              activePreset={activePreset}
              onApplyPreset={handleApplyPreset}
              onResetAll={handleResetAll}
            />
          </div>

          {/* Right Interactive Loading Stations Deck */}
          <div className="xl:col-span-5">
            <LoadingStationsPanel
              loading={loading}
              specs={specs}
              calc={calc}
              highlightedStation={highlightedStation}
              onUpdateLoading={handleUpdateLoading}
              onUpdateSpecs={handleUpdateSpecs}
            />
          </div>
        </section>

        {/* Center of Gravity Envelope Chart */}
        <section id="cg-envelope" className="no-print">
          <CGEnvelopeChart calc={calc} specs={specs} />
        </section>

        {/* Dedicated Aircraft Attitude Simulation Section */}
        <div className="no-print">
          <AttitudeSimulationSection
            calc={calc}
            specs={specs}
            onApplyPreset={handleApplyPreset}
          />
        </div>

        {/* Editable Aircraft Specifications */}
        <div className="no-print">
          <AircraftSpecsEditor
            specs={specs}
            onUpdateSpecs={handleUpdateSpecs}
            onRestoreDefaultSpecs={() => setSpecs(DEFAULT_CESSNA_152_SPECS)}
          />
        </div>

        {/* Printable & Exportable Weight and Balance Report */}
        <WeightBalanceReport calc={calc} specs={specs} />

        {/* Simulator Operating Instructions */}
        <UserInstructions />
      </main>

      <footer className="no-print border-t border-[#262626] bg-[#0B0B0B] py-5 px-4 sm:px-6 mt-6">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
          <span>
            Cessna 152 Interactive Weight &amp; Balance Simulator · Aviation Maintenance Training Tool
          </span>
          <span>
            Educational training reference only. Verify all flight calculations against the aircraft&apos;s approved POH/AFM and Equipment List.
          </span>
        </div>
      </footer>
    </div>
  );
}
