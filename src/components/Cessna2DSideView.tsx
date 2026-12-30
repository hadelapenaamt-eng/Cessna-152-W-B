import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { AircraftSpecs, LoadingState, WeightBalanceCalculations } from '../types/aircraft';
import { MOVABLE_STATIONS } from '../utils/weightBalance';

interface Cessna2DSideViewProps {
  calc: WeightBalanceCalculations;
  loading: LoadingState;
  specs: AircraftSpecs;
  onUpdateLoading: (patch: Partial<LoadingState>) => void;
  onSelectStation?: (stationId: string) => void;
}

// SVG coordinate mapping:
// ViewBox width 920, height 430.
// Nose points LEFT (-X in inches) or RIGHT? Wait: aviation station diagrams conventionally show Nose LEFT (Datum 0 at X=215, Tail right at X=840).
// Let's map Station Inches -> SVG X:
// Station -30" (prop tip) -> x = 110
// Station 0" (Firewall Datum) -> x = 200
// Scale: 3.0 px per inch!
// Station 39" (Pilot/Pax) -> 200 + 39 * 3 = 317
// Station 42" (Fuel) -> 200 + 42 * 3 = 326
// Station 64" (Baggage 1) -> 200 + 64 * 3 = 392
// Station 84" (Baggage 2) -> 200 + 84 * 3 = 452
// Station 230" (Tail tip) -> wait: 200 + 230 * 3 = 890! Fits 920px cleanly!
const DATUM_X = 200;
const PX_PER_INCH = 2.85;

function inchesToSvgX(inches: number): number {
  return DATUM_X + inches * PX_PER_INCH;
}

function svgXToNearestStationArm(svgX: number): number {
  const inches = (svgX - DATUM_X) / PX_PER_INCH;
  let best = MOVABLE_STATIONS[0].arm;
  let bestDist = Infinity;
  for (const st of MOVABLE_STATIONS) {
    const d = Math.abs(st.arm - inches);
    if (d < bestDist) {
      bestDist = d;
      best = st.arm;
    }
  }
  return best;
}

export const Cessna2DSideView: React.FC<Cessna2DSideViewProps> = ({
  calc,
  loading,
  specs,
  onUpdateLoading,
  onSelectStation,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingType, setDraggingType] = useState<'additionalEquipment' | 'otherCargo' | null>(
    null
  );
  const [dragPreviewArm, setDragPreviewArm] = useState<number | null>(null);

  // Pivot around aircraft CG / main fuselage center (~Station 48 in)
  const pivotX = inchesToSvgX(48);
  const pivotY = 205;

  // Since Nose is on the LEFT in this 2D engineering schematic:
  // - TAIL-DOWN / NOSE-UP (calc.pitchDegrees > 0): Nose (left) goes UP, Tail (right) goes DOWN -> POSITIVE clockwise SVG rotation!
  //   Let's verify SVG rotate(deg, cx, cy): positive angle rotates +X (right/tail) DOWN (+Y), and -X (left/nose) UP (-Y)!
  //   Wait: in SVG, +X is right (tail) and +Y is down. Rotating clockwise (+angle) moves +X (tail) toward +Y (down) and -X (nose) toward -Y (up)!
  // - NOSE-DOWN / TAIL-UP (calc.pitchDegrees < 0): negative SVG rotation moves nose (left) DOWN and tail (right) UP!
  // That matches `calc.pitchDegrees` sign directly!
  const svgRotationDeg = calc.pitchDegrees;

  const clientXToSvgX = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return DATUM_X;
    const rect = svg.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 920;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingType) return;
    const svgX = clientXToSvgX(e.clientX);
    const snappedArm = svgXToNearestStationArm(svgX);
    setDragPreviewArm(snappedArm);
    if (draggingType === 'additionalEquipment') {
      onUpdateLoading({ additionalEquipmentArm: snappedArm });
    } else {
      onUpdateLoading({ otherCargoArm: snappedArm });
    }
  };

  const handlePointerUp = () => {
    setDraggingType(null);
    setDragPreviewArm(null);
  };

  const fwdLimitX = inchesToSvgX(calc.activeForwardCgLimit);
  const aftLimitX = inchesToSvgX(calc.aftCgLimit);
  const cgX = inchesToSvgX(calc.cg);
  const zfwCgX = inchesToSvgX(calc.zeroFuelCg);

  const cgStatusColor =
    calc.statusLevel === 'red' ? '#EF4444' : calc.statusLevel === 'yellow' ? '#EAB308' : '#22C55E';

  const rulerTicks = [-20, 0, 15, 31, 39, 42, 64, 84, 120, 160, 200, 230];

  return (
    <div className="w-full h-[460px] lg:h-[520px] bg-[#0B0B0B] rounded-lg border border-[#333333] flex flex-col justify-between overflow-hidden select-none">
      {/* Top Info Strip */}
      <div className="px-4 py-2.5 bg-[#151515] border-b border-[#333333] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-mono font-semibold text-white">
            2D SIDE PROFILE · DATUM 0.0&quot; (FIREWALL)
          </span>
          <span className="text-[#444]">|</span>
          <span
            className="font-mono font-semibold"
            style={{ color: cgStatusColor }}
          >
            {calc.attitudeCondition === 'TAIL_DOWN'
              ? `TAIL-DOWN (+${calc.pitchDegrees.toFixed(1)}°)`
              : calc.attitudeCondition === 'NOSE_DOWN'
                ? `NOSE-DOWN (${calc.pitchDegrees.toFixed(1)}°)`
                : 'LEVEL (0.0°)'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-400">
          <MoveHorizontal className="w-3.5 h-3.5 text-blue-400" />
          <span>Drag Equipment or Cargo tokens horizontally to relocate loading arm</span>
        </div>
      </div>

      {/* Main Interactive Engineering SVG */}
      <div className="relative flex-1 w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 920 400"
          className="w-full h-full touch-none"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <pattern id="engGrid" width="28.5" height="28.5" patternUnits="userSpaceOnUse">
              <path
                d="M 28.5 0 L 0 0 0 28.5"
                fill="none"
                stroke="#1E242D"
                strokeWidth="0.7"
              />
            </pattern>
            <linearGradient id="fuselageGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="65%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>

          {/* Engineering Background Grid */}
          <rect width="920" height="400" fill="#0B0B0B" />
          <rect width="920" height="400" fill="url(#engGrid)" />

          {/* Fixed Horizon Level Reference Line (0° Pitch Reference) */}
          <line
            x1="40"
            y1={pivotY}
            x2="890"
            y2={pivotY}
            stroke="#334155"
            strokeWidth="1.2"
            strokeDasharray="6 4"
          />
          <text x="48" y={pivotY - 7} fill="#64748B" fontSize="10" fontFamily="JetBrains Mono, monospace">
            0.0° HORIZON REF
          </text>

          {/* Fixed Datum (0.0 in) Vertical Reference Line */}
          <line
            x1={DATUM_X}
            y1="45"
            x2={DATUM_X}
            y2="342"
            stroke="#475569"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x={DATUM_X}
            y="38"
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            DATUM 0.0&quot;
          </text>

          {/* Approved CG Envelope Band projected on Datum Ruler */}
          <rect
            x={Math.min(fwdLimitX, aftLimitX)}
            y="328"
            width={Math.max(4, aftLimitX - fwdLimitX)}
            height="14"
            fill="rgba(34, 197, 94, 0.22)"
            stroke="#22C55E"
            strokeWidth="1"
          />

          {/* Movable Station Snap Target Guides (visible while dragging or subtle always) */}
          {MOVABLE_STATIONS.map((st) => {
            const sx = inchesToSvgX(st.arm);
            const isHighlighted = dragPreviewArm === st.arm;
            return (
              <g key={st.id}>
                <line
                  x1={sx}
                  y1={draggingType ? 82 : 292}
                  x2={sx}
                  y2={326}
                  stroke={isHighlighted ? '#3B82F6' : '#2D3748'}
                  strokeWidth={isHighlighted ? 2 : 1}
                  strokeDasharray={isHighlighted ? undefined : '3 3'}
                />
                <text
                  x={sx}
                  y={316}
                  textAnchor="middle"
                  fill={isHighlighted ? '#60A5FA' : '#64748B'}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {st.shortLabel} ({st.arm}&quot;)
                </text>
              </g>
            );
          })}

          {/* =============================================================== */}
          {/* ROTATING CESSNA 152 AIRCRAFT GROUP (Pivots around Lateral Axis) */}
          {/* =============================================================== */}
          <g
            transform={`rotate(${svgRotationDeg}, ${pivotX}, ${pivotY})`}
            style={{ transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            {/* Landing Gear - Nose Gear (Station -7") */}
            <line
              x1={inchesToSvgX(-7)}
              y1="216"
              x2={inchesToSvgX(-10)}
              y2="278"
              stroke="#94A3B8"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx={inchesToSvgX(-10)} cy="283" r="14" fill="#171717" stroke="#64748B" strokeWidth="2.5" />
            <circle cx={inchesToSvgX(-10)} cy="283" r="6" fill="#CBD5E1" />

            {/* Landing Gear - Main Spring Steel Gear (Station 55") */}
            <path
              d={`M ${inchesToSvgX(49)} 222 L ${inchesToSvgX(57)} 278`}
              stroke="#E2E8F0"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx={inchesToSvgX(58)} cy="282" r="17" fill="#171717" stroke="#64748B" strokeWidth="2.5" />
            <circle cx={inchesToSvgX(58)} cy="282" r="7.5" fill="#CBD5E1" />

            {/* Tailcone & Fuselage Silhouette */}
            <path
              d={`
                M ${inchesToSvgX(-22)} 195
                L ${inchesToSvgX(0)} 180
                L ${inchesToSvgX(16)} 178
                L ${inchesToSvgX(30)} 148
                L ${inchesToSvgX(56)} 148
                L ${inchesToSvgX(78)} 172
                L ${inchesToSvgX(218)} 188
                L ${inchesToSvgX(236)} 194
                L ${inchesToSvgX(232)} 206
                L ${inchesToSvgX(92)} 222
                L ${inchesToSvgX(54)} 228
                L ${inchesToSvgX(14)} 228
                L ${inchesToSvgX(-18)} 218
                Z
              `}
              fill="url(#fuselageGrad)"
              stroke="#475569"
              strokeWidth="1.5"
            />

            {/* Blue Aviation Livery Cheatline */}
            <path
              d={`
                M ${inchesToSvgX(-19)} 203
                L ${inchesToSvgX(16)} 206
                L ${inchesToSvgX(54)} 209
                L ${inchesToSvgX(96)} 204
                L ${inchesToSvgX(226)} 195
                L ${inchesToSvgX(226)} 199
                L ${inchesToSvgX(96)} 210
                L ${inchesToSvgX(54)} 216
                L ${inchesToSvgX(16)} 212
                L ${inchesToSvgX(-19)} 208
                Z
              `}
              fill="#2563EB"
            />

            {/* Swept Vertical Tail Fin & Rudder */}
            <path
              d={`
                M ${inchesToSvgX(174)} 183
                L ${inchesToSvgX(202)} 164
                L ${inchesToSvgX(221)} 95
                L ${inchesToSvgX(243)} 97
                L ${inchesToSvgX(246)} 188
                L ${inchesToSvgX(236)} 194
                Z
              `}
              fill="url(#fuselageGrad)"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <path
              d={`M ${inchesToSvgX(221)} 95 L ${inchesToSvgX(243)} 97 L ${inchesToSvgX(243)} 104 L ${inchesToSvgX(219)} 102 Z`}
              fill="#2563EB"
            />

            {/* Horizontal Stabilizer & Elevator */}
            <path
              d={`
                M ${inchesToSvgX(204)} 189
                L ${inchesToSvgX(246)} 189
                L ${inchesToSvgX(244)} 197
                L ${inchesToSvgX(204)} 196
                Z
              `}
              fill="#CBD5E1"
              stroke="#475569"
              strokeWidth="1.2"
            />

            {/* Cockpit Windshield, Door Window & Omni-Vision Rear Window */}
            <path
              d={`
                M ${inchesToSvgX(16)} 178
                L ${inchesToSvgX(31)} 150
                L ${inchesToSvgX(34)} 150
                L ${inchesToSvgX(32)} 178
                Z
              `}
              fill="#0F172A"
              stroke="#64748B"
              strokeWidth="1"
            />
            <path
              d={`
                M ${inchesToSvgX(35)} 152
                L ${inchesToSvgX(54)} 152
                L ${inchesToSvgX(54)} 179
                L ${inchesToSvgX(35)} 179
                Z
              `}
              fill="#0F172A"
              stroke="#64748B"
              strokeWidth="1"
            />
            <path
              d={`
                M ${inchesToSvgX(58)} 153
                L ${inchesToSvgX(75)} 172
                L ${inchesToSvgX(58)} 178
                Z
              `}
              fill="#0F172A"
              stroke="#64748B"
              strokeWidth="1"
            />

            {/* High Wing Cross-Section & Diagonal Wing Strut */}
            <path
              d={`
                M ${inchesToSvgX(26)} 146
                Q ${inchesToSvgX(42)} 137 ${inchesToSvgX(66)} 147
                L ${inchesToSvgX(66)} 151
                L ${inchesToSvgX(26)} 150
                Z
              `}
              fill="#F8FAFC"
              stroke="#475569"
              strokeWidth="1.4"
            />
            <line
              x1={inchesToSvgX(44)}
              y1="224"
              x2={inchesToSvgX(44)}
              y2="151"
              stroke="#E2E8F0"
              strokeWidth="3.5"
            />

            {/* Propeller Spinner & Blades */}
            <path
              d={`
                M ${inchesToSvgX(-31)} 201
                Q ${inchesToSvgX(-24)} 192 ${inchesToSvgX(-22)} 194
                L ${inchesToSvgX(-22)} 214
                Q ${inchesToSvgX(-24)} 216 ${inchesToSvgX(-31)} 201
                Z
              `}
              fill="#CBD5E1"
              stroke="#475569"
              strokeWidth="1.2"
            />
            <rect x={inchesToSvgX(-26)} y="150" width="4" height="102" rx="2" fill="#334155" />
            <rect x={inchesToSvgX(-26)} y="150" width="4" height="10" fill="#FACC15" />
            <rect x={inchesToSvgX(-26)} y="242" width="4" height="10" fill="#FACC15" />

            {/* Fixed Station Load Indicators inside Aircraft */}
            {/* Pilot + Front Passenger */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectStation?.('pilot')}
            >
              <circle
                cx={inchesToSvgX(specs.pilotArm)}
                cy="185"
                r={loading.pilotWeight + loading.frontPassengerWeight > 0 ? 11 : 7}
                fill={loading.pilotWeight + loading.frontPassengerWeight > 0 ? 'rgba(59, 130, 246, 0.85)' : 'rgba(59, 130, 246, 0.25)'}
                stroke="#93C5FD"
                strokeWidth="1.5"
              />
              <text
                x={inchesToSvgX(specs.pilotArm)}
                y="188"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                CREW
              </text>
            </g>

            {/* Fuel Tank Indicator (High Wing Station 42") */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectStation?.('fuel')}
            >
              <rect
                x={inchesToSvgX(specs.fuelArm) - 18}
                y="128"
                width="36"
                height="15"
                rx="3"
                fill={loading.fuelWeight > 0 ? 'rgba(245, 158, 11, 0.85)' : 'rgba(245, 158, 11, 0.25)'}
                stroke="#FCD34D"
                strokeWidth="1.2"
              />
              <text
                x={inchesToSvgX(specs.fuelArm)}
                y="138.5"
                textAnchor="middle"
                fill="#0B0B0B"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                FUEL
              </text>
            </g>

            {/* Baggage Area 1 Indicator */}
            <g
              className="cursor-pointer"
              onClick={() => onSelectStation?.('baggage')}
            >
              <rect
                x={inchesToSvgX(specs.baggageArm) - 16}
                y="186"
                width="32"
                height="18"
                rx="3"
                fill={loading.baggageWeight > 0 ? 'rgba(16, 185, 129, 0.85)' : 'rgba(16, 185, 129, 0.22)'}
                stroke="#6EE7B7"
                strokeWidth="1.2"
              />
              <text
                x={inchesToSvgX(specs.baggageArm)}
                y="198"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                BAG
              </text>
            </g>

            {/* Draggable Additional Equipment Token */}
            <g
              className="cursor-ew-resize"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.target as Element).setPointerCapture?.(e.pointerId);
                setDraggingType('additionalEquipment');
                onSelectStation?.('additionalEquipment');
              }}
            >
              <rect
                x={inchesToSvgX(loading.additionalEquipmentArm) - 20}
                y="214"
                width="40"
                height="18"
                rx="3"
                fill={loading.additionalEquipmentWeight > 0 ? '#06B6D4' : '#164E63'}
                stroke="#67E8F9"
                strokeWidth="1.5"
              />
              <text
                x={inchesToSvgX(loading.additionalEquipmentArm)}
                y="226"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                EQP ⇄
              </text>
            </g>

            {/* Draggable Other Cargo Token */}
            <g
              className="cursor-ew-resize"
              onPointerDown={(e) => {
                e.stopPropagation();
                (e.target as Element).setPointerCapture?.(e.pointerId);
                setDraggingType('otherCargo');
                onSelectStation?.('otherCargo');
              }}
            >
              <rect
                x={inchesToSvgX(loading.otherCargoArm) - 20}
                y="164"
                width="40"
                height="18"
                rx="3"
                fill={loading.otherCargoWeight > 0 ? '#A855F7' : '#4C1D95'}
                stroke="#D8B4FE"
                strokeWidth="1.5"
              />
              <text
                x={inchesToSvgX(loading.otherCargoArm)}
                y="176"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                CRG ⇄
              </text>
            </g>

            {/* Aircraft Center of Gravity Crosshair on Fuselage */}
            <g transform={`translate(${cgX}, ${pivotY})`}>
              <circle r="8" fill={cgStatusColor} fillOpacity="0.25" stroke={cgStatusColor} strokeWidth="2" />
              <line x1="-12" y1="0" x2="12" y2="0" stroke={cgStatusColor} strokeWidth="1.5" />
              <line x1="0" y1="-12" x2="0" y2="12" stroke={cgStatusColor} strokeWidth="1.5" />
            </g>
          </g>

          {/* =============================================================== */}
          {/* FIXED STATION RULER & CG LIMIT MARKERS                          */}
          {/* =============================================================== */}
          <line x1="100" y1="335" x2="885" y2="335" stroke="#475569" strokeWidth="1.5" />
          {rulerTicks.map((inch) => {
            const tx = inchesToSvgX(inch);
            return (
              <g key={inch}>
                <line x1={tx} y1="330" x2={tx} y2="342" stroke="#64748B" strokeWidth="1" />
                <text
                  x={tx}
                  y="355"
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {inch}&quot;
                </text>
              </g>
            );
          })}

          {/* Forward & Aft CG Limit Vertical Markers on Ruler */}
          <line x1={fwdLimitX} y1="322" x2={fwdLimitX} y2="346" stroke="#60A5FA" strokeWidth="2" />
          <line x1={aftLimitX} y1="322" x2={aftLimitX} y2="346" stroke="#F59E0B" strokeWidth="2" />

          {/* ZFW CG Marker */}
          <polygon
            points={`${zfwCgX},334 ${zfwCgX - 4},326 ${zfwCgX + 4},326`}
            fill="#94A3B8"
          />

          {/* Live Takeoff CG Pointer on Ruler */}
          <g transform={`translate(${Math.max(105, Math.min(875, cgX))}, 335)`}>
            <polygon points="0,-10 -6,-21 6,-21" fill={cgStatusColor} />
            <rect
              x="-44"
              y="26"
              width="88"
              height="20"
              rx="3"
              fill="#151515"
              stroke={cgStatusColor}
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="39"
              textAnchor="middle"
              fill={cgStatusColor}
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              CG {calc.cg.toFixed(2)}&quot;
            </text>
          </g>
        </svg>
      </div>

      {/* Bottom Interactive Legend */}
      <div className="px-4 py-2 bg-[#151515] border-t border-[#333333] flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-300 font-mono">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            FWD LIMIT: <strong className="text-blue-400">{calc.activeForwardCgLimit.toFixed(2)}&quot;</strong>
          </span>
          <span>
            AFT LIMIT: <strong className="text-amber-400">{calc.aftCgLimit.toFixed(2)}&quot;</strong>
          </span>
          <span>
            ZFW CG: <strong className="text-gray-200">{calc.zeroFuelCg.toFixed(2)}&quot;</strong>
          </span>
        </div>
        <div className="flex items-center gap-3 text-gray-400">
          <span className="text-cyan-400">EQP: {loading.additionalEquipmentArm.toFixed(0)}&quot;</span>
          <span className="text-purple-400">CRG: {loading.otherCargoArm.toFixed(0)}&quot;</span>
        </div>
      </div>
    </div>
  );
};
