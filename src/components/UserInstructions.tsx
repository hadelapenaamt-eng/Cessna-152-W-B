import React from 'react';
import { BookOpen } from 'lucide-react';

export const UserInstructions: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Inspect Aircraft View (3D or 2D)',
      body: 'Switch between the interactive 3D Cessna 152 model (drag to orbit, scroll to zoom, use camera angle buttons) and the 2D Side Profile schematic showing exact fuselage station arms from Datum 0.0 in.',
    },
    {
      num: '02',
      title: 'Adjust & Relocate Loading Stations',
      body: 'Use the weight sliders or numeric fields (lbs) for Pilot, Front Passenger, Fuel, Baggage, Additional Equipment, and Other Cargo. In the 2D Side View, drag Equipment (EQP) or Cargo (CRG) tokens horizontally to relocate them between stations.',
    },
    {
      num: '03',
      title: 'Observe Attitude & CG Envelope',
      body: 'Every load change recalculates individual moments, total weight, and CG immediately. When the Aft CG limit is exceeded, the aircraft physically pitches Tail-Down / Nose-Up. When Forward CG is exceeded, it pitches Nose-Down / Tail-Up.',
    },
    {
      num: '04',
      title: 'Test Presets, Edit POH Specs & Export',
      body: 'Run one-click loading presets to test exceedances, customize Basic Empty Weight or arms in Aircraft Specifications to match your POH/AFM, and print or download the complete Weight & Balance Report.',
    },
  ];

  return (
    <section
      id="user-guide"
      className="no-print bg-[#202020] border border-[#333333] rounded-lg p-5"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <BookOpen className="w-5 h-5 text-blue-400" />
        <h2 className="font-display text-2xl font-bold tracking-wide text-white">
          Simulator Operating Instructions
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {steps.map((st) => (
          <div
            key={st.num}
            className="bg-[#151515] border border-[#333333] rounded-md p-4 flex flex-col justify-between"
          >
            <div>
              <div className="font-mono text-xs font-bold text-blue-400 mb-1">
                STEP {st.num}
              </div>
              <h3 className="text-sm font-semibold text-white mb-2">{st.title}</h3>
              <p className="text-xs text-gray-400 leading-relaxed">{st.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
