import {
  AircraftSpecs,
  AttitudeCondition,
  LoadingPreset,
  LoadingState,
  MovableStationOption,
  StationBreakdownItem,
  StatusLevel,
  WeightBalanceCalculations,
} from '../types/aircraft';

export const FUEL_LBS_PER_GALLON = 6.0;
export const BAGGAGE_AREA1_STRUCTURAL_MAX_LBS = 120;

export const SEAT_POSITION_OPTIONS = [
  { label: 'Full Fwd', arm: 33.0, note: 'POH Forward Stop (33.0 in)' },
  { label: 'Mid Fwd', arm: 36.0, note: 'POH Mid-Forward (36.0 in)' },
  { label: 'Std POH', arm: 39.0, note: 'POH Standard Avg (39.0 in)' },
  { label: 'Full Aft', arm: 41.0, note: 'POH Aft Stop (41.0 in)' },
];

export const MOVABLE_STATIONS: MovableStationOption[] = [
  {
    id: 'nose',
    label: 'Fwd Firewall / Avionics Bay',
    shortLabel: 'Fwd Bay',
    arm: 15.0,
    description: 'Forward equipment bay aft of engine firewall (15.0 in)',
  },
  {
    id: 'cabin',
    label: 'Cabin Floor / Seat Station',
    shortLabel: 'Cabin',
    arm: 39.0,
    description: 'Main cockpit floor & seat rails (39.0 in)',
  },
  {
    id: 'baggage1',
    label: 'Baggage Area 1',
    shortLabel: 'Bag 1',
    arm: 64.0,
    description: 'Primary forward baggage compartment (64.0 in)',
  },
  {
    id: 'baggage2',
    label: 'Baggage Area 2 (Aft Shelf)',
    shortLabel: 'Bag 2 Aft',
    arm: 84.0,
    description: 'Aft baggage extension shelf (84.0 in)',
  },
];

// Authentic Cessna 152 POH Section 6 Reference Configuration:
// - Pilot & Front Passenger adjustable seat range: 33.0" (fwd) to 41.0" (aft), default 33.0" forward seat station
// - Fuel (24.5 gal usable @ 6.0 lb/gal): 42.0"
// - Baggage Area 1: 64.0" (max 120 lbs)
// - Baggage Area 2 (Aft): 84.0" (max 40 lbs)
// - CG Envelope: Fwd 31.0" (<=1,350 lbs) tapering to 32.65" (1,670 lbs); Aft 36.5"
export const DEFAULT_CESSNA_152_SPECS: AircraftSpecs = {
  registration: 'N152AMT',
  model: 'Cessna 152',
  dataSourceType: 'sample',
  basicEmptyWeight: 1100,
  basicEmptyMoment: 33000, // 1100 lbs * 30.00 in datum arm
  maxGrossWeight: 1670,
  minEnvelopeWeight: 1000,
  fuelCapacityLbs: 147, // 24.5 gal usable standard tanks @ 6.0 lbs/gal
  fuelArm: 42.0,
  pilotArm: 33.0, // POH Front Seat Forward Station (range 33.0" - 41.0")
  frontPassengerArm: 33.0, // POH Front Seat Forward Station (range 33.0" - 41.0")
  rearPassengerArm: 64.0,
  supportsRearPassenger: false, // Standard Cessna 152 is a 2-seat trainer
  baggageArm: 64.0,
  forwardCgBase: 31.0,
  forwardCgInflectionWeight: 1350,
  forwardCgMaxWeight: 32.65,
  aftCgLimit: 36.5,
};

export const DEFAULT_LOADING_STATE: LoadingState = {
  pilotWeight: 155,
  frontPassengerWeight: 115,
  rearPassengerWeight: 0,
  fuelWeight: 90, // 15.0 gal
  baggageWeight: 95,
  additionalEquipmentWeight: 0,
  additionalEquipmentArm: 15.0,
  otherCargoWeight: 0,
  otherCargoArm: 84.0,
};

export const LOADING_PRESETS: LoadingPreset[] = [
  {
    id: 'normal',
    name: 'Normal Loading',
    shortDescription: 'Balanced dual-training load within weight and CG limits.',
    expectedOutcome: 'Within limits · Level attitude',
    loading: {
      pilotWeight: 155,
      frontPassengerWeight: 115,
      rearPassengerWeight: 0,
      fuelWeight: 90,
      baggageWeight: 95,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 0,
      otherCargoArm: 84.0,
    },
  },
  {
    id: 'heavy_pax',
    name: 'Heavy Pilot and Passenger',
    shortDescription: 'Heavy front-seat occupants (230 + 220 lbs) with empty baggage.',
    expectedOutcome: 'Forward CG exceeded · Nose-down',
    loading: {
      pilotWeight: 230,
      frontPassengerWeight: 220,
      rearPassengerWeight: 0,
      fuelWeight: 90,
      baggageWeight: 0,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 0,
      otherCargoArm: 84.0,
    },
  },
  {
    id: 'excessive_baggage',
    name: 'Excessive Baggage',
    shortDescription: 'Solo pilot with low fuel and heavy aft baggage loading.',
    expectedOutcome: 'Aft CG exceeded · Tail-down condition',
    loading: {
      pilotWeight: 135,
      frontPassengerWeight: 0,
      rearPassengerWeight: 0,
      fuelWeight: 48,
      baggageWeight: 120,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 105,
      otherCargoArm: 84.0,
    },
  },
  {
    id: 'forward_cg',
    name: 'Forward CG Exceedance',
    shortDescription: 'Maximum forward seat loading (250 + 240 lbs) exceeding forward limit.',
    expectedOutcome: 'Forward CG exceeded · Nose-down condition',
    loading: {
      pilotWeight: 250,
      frontPassengerWeight: 240,
      rearPassengerWeight: 0,
      fuelWeight: 60,
      baggageWeight: 0,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 0,
      otherCargoArm: 84.0,
    },
  },
  {
    id: 'aft_cg',
    name: 'Aft CG Exceedance',
    shortDescription: 'Severe aft loading across Baggage Area 1 (64 in) & Area 2 (84 in).',
    expectedOutcome: 'Severe Aft CG · Pronounced tail-down',
    loading: {
      pilotWeight: 120,
      frontPassengerWeight: 0,
      rearPassengerWeight: 0,
      fuelWeight: 48,
      baggageWeight: 120,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 150,
      otherCargoArm: 84.0,
    },
  },
  {
    id: 'max_gross',
    name: 'Maximum Gross Weight Exceedance',
    shortDescription: 'Full fuel, heavy crew, and baggage exceeding 1,670 lbs.',
    expectedOutcome: 'Overweight warning · Exceeds 1,670 lbs',
    loading: {
      pilotWeight: 220,
      frontPassengerWeight: 220,
      rearPassengerWeight: 0,
      fuelWeight: 147,
      baggageWeight: 120,
      additionalEquipmentWeight: 0,
      additionalEquipmentArm: 15.0,
      otherCargoWeight: 40,
      otherCargoArm: 84.0,
    },
  },
];

export function getForwardCgLimitAtWeight(weight: number, specs: AircraftSpecs): number {
  if (weight <= specs.forwardCgInflectionWeight) {
    return specs.forwardCgBase;
  }
  const weightSpan = Math.max(1, specs.maxGrossWeight - specs.forwardCgInflectionWeight);
  const ratio = Math.min(1, (weight - specs.forwardCgInflectionWeight) / weightSpan);
  return specs.forwardCgBase + (specs.forwardCgMaxWeight - specs.forwardCgBase) * ratio;
}

export function calculateWeightAndBalance(
  loading: LoadingState,
  specs: AircraftSpecs
): WeightBalanceCalculations {
  const safeVal = (v: number) => (Number.isFinite(v) && v >= 0 ? v : 0);

  const bewWeight = safeVal(specs.basicEmptyWeight);
  const bewMoment =
    Number.isFinite(specs.basicEmptyMoment) && specs.basicEmptyMoment >= 0
      ? specs.basicEmptyMoment
      : 0;
  const bewArm = bewWeight > 0 ? bewMoment / bewWeight : 0;

  const pilotW = safeVal(loading.pilotWeight);
  const frontPaxW = safeVal(loading.frontPassengerWeight);
  const rearPaxW = specs.supportsRearPassenger ? safeVal(loading.rearPassengerWeight) : 0;
  const fuelW = safeVal(loading.fuelWeight);
  const baggageW = safeVal(loading.baggageWeight);
  const addEquipW = safeVal(loading.additionalEquipmentWeight);
  const otherCargoW = safeVal(loading.otherCargoWeight);

  const stations: StationBreakdownItem[] = [
    {
      id: 'bew',
      label: 'Basic Empty Weight (BEW)',
      weight: bewWeight,
      arm: bewArm,
      moment: bewMoment,
      enabled: true,
      color: '#94A3B8',
    },
    {
      id: 'pilot',
      label: 'Pilot (Front Left Seat)',
      weight: pilotW,
      arm: specs.pilotArm,
      moment: pilotW * specs.pilotArm,
      enabled: true,
      color: '#3B82F6',
    },
    {
      id: 'frontPassenger',
      label: 'Front Passenger (Front Right Seat)',
      weight: frontPaxW,
      arm: specs.frontPassengerArm,
      moment: frontPaxW * specs.frontPassengerArm,
      enabled: true,
      color: '#60A5FA',
    },
    {
      id: 'rearPassenger',
      label: 'Rear Passenger (Optional Station)',
      weight: rearPaxW,
      arm: specs.rearPassengerArm,
      moment: rearPaxW * specs.rearPassengerArm,
      enabled: specs.supportsRearPassenger,
      color: '#818CF8',
    },
    {
      id: 'fuel',
      label: 'Fuel (Avgas 100LL · 6.0 lb/gal)',
      weight: fuelW,
      arm: specs.fuelArm,
      moment: fuelW * specs.fuelArm,
      maxRecommended: specs.fuelCapacityLbs,
      enabled: true,
      color: '#F59E0B',
    },
    {
      id: 'baggage',
      label: 'Baggage Compartment (Area 1)',
      weight: baggageW,
      arm: specs.baggageArm,
      moment: baggageW * specs.baggageArm,
      maxRecommended: BAGGAGE_AREA1_STRUCTURAL_MAX_LBS,
      enabled: true,
      color: '#10B981',
    },
    {
      id: 'additionalEquipment',
      label: 'Additional Equipment',
      weight: addEquipW,
      arm: loading.additionalEquipmentArm,
      moment: addEquipW * loading.additionalEquipmentArm,
      movable: true,
      enabled: true,
      color: '#06B6D4',
    },
    {
      id: 'otherCargo',
      label: 'Other Cargo',
      weight: otherCargoW,
      arm: loading.otherCargoArm,
      moment: otherCargoW * loading.otherCargoArm,
      movable: true,
      enabled: true,
      color: '#A855F7',
    },
  ];

  const totalWeight = stations.reduce((sum, s) => sum + (s.enabled ? s.weight : 0), 0);
  const totalMoment = stations.reduce((sum, s) => sum + (s.enabled ? s.moment : 0), 0);
  const totalAddedWeight = totalWeight - bewWeight;
  const totalPayload = totalAddedWeight;
  const cg = totalWeight > 0 ? totalMoment / totalWeight : 0;

  const fuelMoment = fuelW * specs.fuelArm;
  const zeroFuelWeight = Math.max(0, totalWeight - fuelW);
  const zeroFuelMoment = Math.max(0, totalMoment - fuelMoment);
  const zeroFuelCg = zeroFuelWeight > 0 ? zeroFuelMoment / zeroFuelWeight : 0;

  const activeForwardCgLimit = getForwardCgLimitAtWeight(totalWeight, specs);
  const aftCgLimit = specs.aftCgLimit;

  const overweightAmount = Math.max(0, totalWeight - specs.maxGrossWeight);
  const isOverweight = totalWeight > specs.maxGrossWeight + 0.001;
  const isForwardCgExceeded = cg < activeForwardCgLimit - 0.001;
  const isAftCgExceeded = cg > aftCgLimit + 0.001;
  const isBaggageStructuralExceeded = baggageW > BAGGAGE_AREA1_STRUCTURAL_MAX_LBS + 0.001;

  const isApproachingWeight = !isOverweight && totalWeight >= specs.maxGrossWeight * 0.95;
  const isApproachingFwdCg = !isForwardCgExceeded && cg - activeForwardCgLimit <= 0.4;
  const isApproachingAftCg = !isAftCgExceeded && aftCgLimit - cg <= 0.4;

  const warnings: string[] = [];
  if (isAftCgExceeded) {
    warnings.push('AFT CG LIMIT EXCEEDED – TAIL-DOWN CONDITION');
  }
  if (isForwardCgExceeded) {
    warnings.push('FORWARD CG LIMIT EXCEEDED – NOSE-DOWN CONDITION');
  }
  if (isOverweight) {
    warnings.push(
      `MAXIMUM GROSS WEIGHT EXCEEDED (+${overweightAmount.toFixed(1)} lbs over ${specs.maxGrossWeight} lbs limit)`
    );
  }
  if (isBaggageStructuralExceeded) {
    warnings.push(
      `Baggage Area 1 structural limit exceeded (${baggageW.toFixed(1)} / ${BAGGAGE_AREA1_STRUCTURAL_MAX_LBS} lbs max)`
    );
  }
  if (fuelW > specs.fuelCapacityLbs + 0.001) {
    warnings.push(
      `Fuel weight exceeds configured usable capacity (${fuelW.toFixed(1)} / ${specs.fuelCapacityLbs} lbs max)`
    );
  }

  let statusLevel: StatusLevel = 'green';
  let statusHeadline = 'WEIGHT AND BALANCE WITHIN LIMITS';

  if (isAftCgExceeded || isForwardCgExceeded || isOverweight) {
    statusLevel = 'red';
    if (isAftCgExceeded && !isOverweight) {
      statusHeadline = 'AFT CG LIMIT EXCEEDED – TAIL-DOWN CONDITION';
    } else if (isForwardCgExceeded && !isOverweight) {
      statusHeadline = 'FORWARD CG LIMIT EXCEEDED – NOSE-DOWN CONDITION';
    } else if (isOverweight && !isAftCgExceeded && !isForwardCgExceeded) {
      statusHeadline = 'MAXIMUM GROSS WEIGHT EXCEEDED';
    } else {
      statusHeadline = 'MULTIPLE WEIGHT AND BALANCE LIMITS EXCEEDED';
    }
  } else if (
    isApproachingWeight ||
    isApproachingFwdCg ||
    isApproachingAftCg ||
    isBaggageStructuralExceeded ||
    fuelW > specs.fuelCapacityLbs + 0.001
  ) {
    statusLevel = 'yellow';
    if (isBaggageStructuralExceeded) {
      statusHeadline = 'CAUTION – BAGGAGE COMPARTMENT LIMIT EXCEEDED';
    } else if (isApproachingWeight) {
      statusHeadline = 'CAUTION – APPROACHING MAXIMUM GROSS WEIGHT';
    } else if (isApproachingAftCg) {
      statusHeadline = 'CAUTION – APPROACHING AFT CG LIMIT';
    } else if (isApproachingFwdCg) {
      statusHeadline = 'CAUTION – APPROACHING FORWARD CG LIMIT';
    } else {
      statusHeadline = 'CAUTION – APPROACHING OPERATING LIMITS';
    }
  }

  let attitudeCondition: AttitudeCondition = 'LEVEL';
  let pitchDegrees = 0;

  // Attitude strictly derived from calculated CG relative to approved limits:
  // Positive pitch = Nose UP / Tail DOWN (Aft CG exceeded)
  // Negative pitch = Nose DOWN / Tail UP (Forward CG exceeded)
  if (isAftCgExceeded) {
    attitudeCondition = 'TAIL_DOWN';
    const delta = cg - aftCgLimit;
    pitchDegrees = Math.min(16, 6 + delta * 4.5);
  } else if (isForwardCgExceeded) {
    attitudeCondition = 'NOSE_DOWN';
    const delta = activeForwardCgLimit - cg;
    pitchDegrees = -Math.min(14, 6 + delta * 4.5);
  } else {
    attitudeCondition = 'LEVEL';
    pitchDegrees = 0;
  }

  // Cessna 152 MAC ~ 56.8 in, LEMAC ~ 21.6 in (approximate reference)
  const cgPercentMacApprox = ((cg - 21.6) / 56.8) * 100;

  return {
    stations,
    basicEmptyWeight: bewWeight,
    basicEmptyArm: bewArm,
    basicEmptyMoment: bewMoment,
    totalAddedWeight,
    totalPayload,
    zeroFuelWeight,
    zeroFuelMoment,
    zeroFuelCg,
    totalWeight,
    totalMoment,
    cg,
    activeForwardCgLimit,
    aftCgLimit,
    maxGrossWeight: specs.maxGrossWeight,
    overweightAmount,
    isOverweight,
    isForwardCgExceeded,
    isAftCgExceeded,
    isApproachingWeight,
    isApproachingFwdCg,
    isApproachingAftCg,
    isBaggageStructuralExceeded,
    statusLevel,
    statusHeadline,
    warnings,
    attitudeCondition,
    pitchDegrees,
    cgPercentMacApprox,
  };
}
