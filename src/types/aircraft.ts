export type StatusLevel = 'green' | 'yellow' | 'red';

export type AttitudeCondition = 'LEVEL' | 'TAIL_DOWN' | 'NOSE_DOWN';

export type MovableStationId = 'nose' | 'cabin' | 'baggage1' | 'baggage2';

export interface MovableStationOption {
  id: MovableStationId;
  label: string;
  shortLabel: string;
  arm: number;
  description: string;
}

export interface AircraftSpecs {
  registration: string;
  model: string;
  dataSourceType: 'sample' | 'verified';
  basicEmptyWeight: number;
  basicEmptyMoment: number;
  maxGrossWeight: number;
  minEnvelopeWeight: number;
  fuelCapacityLbs: number;
  fuelArm: number;
  pilotArm: number;
  frontPassengerArm: number;
  rearPassengerArm: number;
  supportsRearPassenger: boolean;
  baggageArm: number;
  forwardCgBase: number;
  forwardCgInflectionWeight: number;
  forwardCgMaxWeight: number;
  aftCgLimit: number;
}

export interface LoadingState {
  pilotWeight: number;
  frontPassengerWeight: number;
  rearPassengerWeight: number;
  fuelWeight: number;
  baggageWeight: number;
  additionalEquipmentWeight: number;
  additionalEquipmentArm: number;
  otherCargoWeight: number;
  otherCargoArm: number;
}

export interface StationBreakdownItem {
  id:
    | 'bew'
    | 'pilot'
    | 'frontPassenger'
    | 'rearPassenger'
    | 'fuel'
    | 'baggage'
    | 'additionalEquipment'
    | 'otherCargo';
  label: string;
  weight: number;
  arm: number;
  moment: number;
  maxRecommended?: number;
  movable?: boolean;
  enabled: boolean;
  color: string;
}

export interface WeightBalanceCalculations {
  stations: StationBreakdownItem[];
  basicEmptyWeight: number;
  basicEmptyArm: number;
  basicEmptyMoment: number;
  totalAddedWeight: number;
  totalPayload: number;
  zeroFuelWeight: number;
  zeroFuelMoment: number;
  zeroFuelCg: number;
  totalWeight: number;
  totalMoment: number;
  cg: number;
  activeForwardCgLimit: number;
  aftCgLimit: number;
  maxGrossWeight: number;
  overweightAmount: number;
  isOverweight: boolean;
  isForwardCgExceeded: boolean;
  isAftCgExceeded: boolean;
  isApproachingWeight: boolean;
  isApproachingFwdCg: boolean;
  isApproachingAftCg: boolean;
  isBaggageStructuralExceeded: boolean;
  statusLevel: StatusLevel;
  statusHeadline: string;
  warnings: string[];
  attitudeCondition: AttitudeCondition;
  pitchDegrees: number;
  cgPercentMacApprox: number;
}

export type PresetId =
  | 'normal'
  | 'heavy_pax'
  | 'excessive_baggage'
  | 'forward_cg'
  | 'aft_cg'
  | 'max_gross';

export interface LoadingPreset {
  id: PresetId;
  name: string;
  shortDescription: string;
  expectedOutcome: string;
  loading: LoadingState;
}
