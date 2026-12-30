import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  RotateCcw,
  Eye,
  Compass,
  Power,
  SlidersHorizontal,
  X,
  Crosshair,
} from 'lucide-react';
import { AircraftSpecs, LoadingState, WeightBalanceCalculations } from '../types/aircraft';
import {
  buildCessna152Model,
  COCKPIT_PART_INFO,
  CockpitPartId,
  stationInchesToX,
} from '../three/buildCessna152';

interface Cessna3DViewProps {
  calc: WeightBalanceCalculations;
  loading: LoadingState;
  specs: AircraftSpecs;
}

type CameraPresetKey = 'perspective' | 'side' | 'top' | 'front' | 'rear';
type FlapPosition = 0 | 10 | 20 | 30;
type TriInput = -1 | 0 | 1;
type EngineStatusLabel = 'OFF' | 'STARTING' | 'RUNNING' | 'STOPPING';

interface CameraPresetConfig {
  label: string;
  mode: 'perspective' | 'orthographic';
  pos: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  orthoSpanWidth: number;
  orthoSpanHeight: number;
}

const CAMERA_PRESETS: Record<CameraPresetKey, CameraPresetConfig> = {
  perspective: {
    label: '3/4 Studio View',
    mode: 'perspective',
    pos: [13.2, 5.4, 16.4],
    target: [-1.7, -0.2, 0],
    up: [0, 1, 0],
    orthoSpanWidth: 20,
    orthoSpanHeight: 12,
  },
  side: {
    label: 'Side Profile',
    mode: 'orthographic',
    pos: [-1.8, -0.1, 26],
    target: [-1.8, -0.1, 0],
    up: [0, 1, 0],
    orthoSpanWidth: 14.5,
    orthoSpanHeight: 7.4,
  },
  top: {
    label: 'Top Plan',
    mode: 'orthographic',
    pos: [-1.8, 26, 0],
    target: [-1.8, 0, 0],
    up: [0, 0, -1],
    orthoSpanWidth: 16.0,
    orthoSpanHeight: 18.6,
  },
  front: {
    label: 'Nose View',
    mode: 'orthographic',
    pos: [24, -0.1, 0],
    target: [-1.8, -0.1, 0],
    up: [0, 1, 0],
    orthoSpanWidth: 18.6,
    orthoSpanHeight: 7.4,
  },
  rear: {
    label: 'Rear View',
    mode: 'orthographic',
    pos: [-26, -0.1, 0],
    target: [-1.8, -0.1, 0],
    up: [0, 1, 0],
    orthoSpanWidth: 18.6,
    orthoSpanHeight: 7.4,
  },
};

const BASE_YOKE_X = stationInchesToX(25.5);
const PIVOT_WORLD_X = stationInchesToX(45);
const PROP_TARGET_RAD_S = 28.0;
const PROP_MAX_RPM_DISPLAY = 2350;
const WHEEL_MAIN_TARGET_RAD_S = 6.2;
const WHEEL_NOSE_RATIO = 0.27 / 0.22;

const _targetCamPos = new THREE.Vector3();
const _targetCtrl = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();

function computeCockpitCameraPose(
  pitchDeg: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const rad = THREE.MathUtils.degToRad(pitchDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rotateAroundPivot = (wx: number, wy: number, wz: number, out: THREE.Vector3) => {
    const lx = wx - PIVOT_WORLD_X;
    out.set(PIVOT_WORLD_X + lx * cos - wy * sin, lx * sin + wy * cos, wz);
  };

  // Inside rear cabin behind front seats looking straight forward at Six-Pack & dual yokes
  rotateAroundPivot(0.28, 0.36, 0.06, outPos);
  rotateAroundPivot(1.94, 0.17, 0.0, outTarget);
}

function createHangarFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f1012';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(96, 165, 250, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function updateOrthoFrustum(
  orthoCam: THREE.OrthographicCamera,
  aspect: number,
  spanWidth: number,
  spanHeight: number
) {
  const paddedW = spanWidth * 1.12;
  const paddedH = spanHeight * 1.15;
  let halfH = paddedH / 2;
  let halfW = halfH * aspect;
  if (halfW * 2 < paddedW) {
    halfW = paddedW / 2;
    halfH = halfW / aspect;
  }
  orthoCam.left = -halfW;
  orthoCam.right = halfW;
  orthoCam.top = halfH;
  orthoCam.bottom = -halfH;
  orthoCam.updateProjectionMatrix();
}

export const Cessna3DView: React.FC<Cessna3DViewProps> = ({ calc, loading, specs }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetKey | 'cockpit'>('perspective');
  const [contextLost, setContextLost] = useState(false);

  // Interactive aircraft system states
  const [engineOn, setEngineOn] = useState(false);
  const [engineReadout, setEngineReadout] = useState<{
    status: EngineStatusLabel;
    spinning: boolean;
    rpm: number;
  }>({
    status: 'OFF',
    spinning: false,
    rpm: 0,
  });
  const [flapAngle, setFlapAngle] = useState<FlapPosition>(0);
  const [aileronInput, setAileronInput] = useState<TriInput>(0);
  const [elevatorInput, setElevatorInput] = useState<TriInput>(0);
  const [rudderInput, setRudderInput] = useState<TriInput>(0);
  const [groundRoll, setGroundRoll] = useState(false);
  const [controlsExpanded, setControlsExpanded] = useState(false);
  const [hoveredPart, setHoveredPart] = useState<CockpitPartId | null>(null);
  const [selectedPart, setSelectedPart] = useState<CockpitPartId | null>(null);

  const simStateRef = useRef({ calc, loading, specs });
  simStateRef.current = { calc, loading, specs };

  const interactiveRef = useRef({
    engineOn: false,
    flapAngle: 0 as FlapPosition,
    aileronInput: 0 as TriInput,
    elevatorInput: 0 as TriInput,
    rudderInput: 0 as TriInput,
    groundRoll: false,
    hoveredPart: null as CockpitPartId | null,
    selectedPart: null as CockpitPartId | null,
  });
  interactiveRef.current = {
    engineOn,
    flapAngle,
    aileronInput,
    elevatorInput,
    rudderInput,
    groundRoll,
    hoveredPart,
    selectedPart,
  };

  const cameraPresetRef = useRef<{
    key: CameraPresetKey | 'cockpit';
    transitionActive: boolean;
    needsApply: boolean;
  }>({
    key: 'perspective',
    transitionActive: false,
    needsApply: false,
  });

  const requestRenderRef = useRef<() => void>(() => {});

  useEffect(() => {
    requestRenderRef.current();
  }, [
    calc,
    loading,
    specs,
    engineOn,
    flapAngle,
    aileronInput,
    elevatorInput,
    rudderInput,
    groundRoll,
    hoveredPart,
    selectedPart,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(300, container.clientHeight);
    let currentAspect = width / height;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRenderRef.current();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0b);
    scene.fog = new THREE.FogExp2(0x0b0b0b, 0.015);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Perspective camera (30 deg FOV avoids wide-angle distortion)
    const perspCamera = new THREE.PerspectiveCamera(30, currentAspect, 0.1, 180);
    perspCamera.position.set(...CAMERA_PRESETS.perspective.pos);

    // Orthographic camera (for distortion-free Side, Top, Nose, Rear engineering views)
    const orthoCamera = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 180);
    updateOrthoFrustum(
      orthoCamera,
      currentAspect,
      CAMERA_PRESETS.side.orthoSpanWidth,
      CAMERA_PRESETS.side.orthoSpanHeight
    );

    const perspControls = new OrbitControls(perspCamera, renderer.domElement);
    perspControls.target.set(...CAMERA_PRESETS.perspective.target);
    perspControls.enableDamping = !isSoftwareGl;
    perspControls.dampingFactor = 0.08;
    perspControls.minDistance = 5.5;
    perspControls.maxDistance = 40;
    perspControls.maxPolarAngle = Math.PI * 0.495;

    const orthoControls = new OrbitControls(orthoCamera, renderer.domElement);
    orthoControls.target.set(...CAMERA_PRESETS.side.target);
    orthoControls.enableDamping = !isSoftwareGl;
    orthoControls.dampingFactor = 0.08;
    orthoControls.minZoom = 0.5;
    orthoControls.maxZoom = 4.5;
    orthoControls.enabled = false;

    let activeCamera: THREE.Camera = perspCamera;
    let activeControls: OrbitControls = perspControls;

    // 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(10, 16, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
    fillLight.position.set(-12, 6, -10);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf1f5f9, 1.0);
    rimLight.position.set(-4, 9, -14);
    scene.add(rimLight);

    // Hangar Floor & Contact Shadow Plane (positioned cleanly below pitch excursion)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createHangarFloorTexture(maxAniso);
    const floorGeo = new THREE.PlaneGeometry(90, 90);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.25,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -2.65;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(16, 18);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.set(-1.8, -2.62, 0);
    scene.add(shadowPlane);

    // Horizon Level Reference Wire (0 deg pitch datum plane)
    const refPoints = [
      new THREE.Vector3(4.5, 0, 2.5),
      new THREE.Vector3(-8.5, 0, 2.5),
      new THREE.Vector3(-8.5, 0, -2.5),
      new THREE.Vector3(4.5, 0, -2.5),
      new THREE.Vector3(4.5, 0, 2.5),
    ];
    const refLineGeo = new THREE.BufferGeometry().setFromPoints(refPoints);
    const refLineMat = new THREE.LineDashedMaterial({
      color: 0x475569,
      dashSize: 0.35,
      gapSize: 0.2,
      transparent: true,
      opacity: 0.55,
    });
    const refLine = new THREE.Line(refLineGeo, refLineMat);
    refLine.computeLineDistances();
    scene.add(refLine);

    const cessna = buildCessna152Model(maxAniso);
    scene.add(cessna.rootGroup);

    if (!isSoftwareGl) {
      renderer.compile(scene, perspCamera);
    }

    // Continuous damped animation state
    let currentPitchDeg = simStateRef.current.calc.pitchDegrees;
    let currentCgX = stationInchesToX(simStateRef.current.calc.cg);
    let propSpeed = 0;
    let wheelSpeed = 0;
    let curFlapRad = 0;
    let curAilLeftRad = 0;
    let curAilRightRad = 0;
    let curElevRad = 0;
    let curRudderRad = 0;
    let curYokeRollRad = 0;
    let curYokeOffsetX = 0;
    const curHighlightOpacity: Record<CockpitPartId, number> = {
      instrumentPanel: 0,
      controlYoke: 0,
      seats: 0,
    };

    let lastTime = performance.now();
    let lastReadoutPush = 0;
    let lastStatusPush: EngineStatusLabel = 'OFF';
    let lastSpinPush = false;
    let lastRpmPush = 0;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const applyCameraPresetNow = () => {
      const key = cameraPresetRef.current.key;
      if (key === 'cockpit') {
        orthoControls.enabled = false;
        perspControls.enabled = true;
        activeCamera = perspCamera;
        activeControls = perspControls;
        perspCamera.up.set(0, 1, 0);
        perspControls.minDistance = 0.8;
        perspControls.maxPolarAngle = Math.PI * 0.65;

        computeCockpitCameraPose(currentPitchDeg, _tmpVecA, _tmpVecB);
        if (!cameraPresetRef.current.transitionActive || isSoftwareGl) {
          perspCamera.position.copy(_tmpVecA);
          perspControls.target.copy(_tmpVecB);
          perspControls.update();
          cameraPresetRef.current.transitionActive = false;
        }
      } else {
        const preset = CAMERA_PRESETS[key];
        if (preset.mode === 'perspective') {
          orthoControls.enabled = false;
          perspControls.enabled = true;
          activeCamera = perspCamera;
          activeControls = perspControls;
          perspCamera.up.set(...preset.up);
          perspControls.minDistance = 5.5;
          perspControls.maxPolarAngle = Math.PI * 0.495;

          if (!cameraPresetRef.current.transitionActive || isSoftwareGl) {
            perspCamera.position.set(...preset.pos);
            perspControls.target.set(...preset.target);
            perspControls.update();
            cameraPresetRef.current.transitionActive = false;
          }
        } else {
          perspControls.enabled = false;
          orthoControls.enabled = true;
          activeCamera = orthoCamera;
          activeControls = orthoControls;

          updateOrthoFrustum(
            orthoCamera,
            currentAspect,
            preset.orthoSpanWidth,
            preset.orthoSpanHeight
          );
          orthoCamera.zoom = 1;
          orthoCamera.up.set(...preset.up);
          orthoCamera.position.set(...preset.pos);
          orthoControls.target.set(...preset.target);
          orthoControls.update();
          cameraPresetRef.current.transitionActive = false;
        }
      }
      cameraPresetRef.current.needsApply = false;
    };

    const syncAircraftVisuals = (dt: number, now: number): boolean => {
      const { calc: c, loading: l, specs: s } = simStateRef.current;
      const ia = interactiveRef.current;
      let needsMoreFrames = false;

      if (cameraPresetRef.current.needsApply) {
        applyCameraPresetNow();
      }

      // 1. Damped physical lateral-axis pitch rotation (Nose-Down / Level / Tail-Down)
      const targetPitchDeg = c.pitchDegrees;
      if (Math.abs(currentPitchDeg - targetPitchDeg) > 0.02) {
        currentPitchDeg = isSoftwareGl
          ? targetPitchDeg
          : THREE.MathUtils.damp(currentPitchDeg, targetPitchDeg, 7.5, dt);
        if (Math.abs(currentPitchDeg - targetPitchDeg) > 0.02) {
          needsMoreFrames = true;
        }
      } else {
        currentPitchDeg = targetPitchDeg;
      }
      cessna.aircraftPivot.rotation.z = THREE.MathUtils.degToRad(currentPitchDeg);

      // 2. Live CG Prism position & status color
      const targetCgX = stationInchesToX(c.cg);
      if (Math.abs(currentCgX - targetCgX) > 0.002) {
        currentCgX = isSoftwareGl
          ? targetCgX
          : THREE.MathUtils.damp(currentCgX, targetCgX, 9, dt);
        if (Math.abs(currentCgX - targetCgX) > 0.002) {
          needsMoreFrames = true;
        }
      } else {
        currentCgX = targetCgX;
      }
      cessna.cgMarkerGroup.position.x = currentCgX;
      cessna.fwdLimitBracket.position.x = stationInchesToX(c.activeForwardCgLimit);
      cessna.aftLimitBracket.position.x = stationInchesToX(c.aftCgLimit);

      const statusHex =
        c.statusLevel === 'red' ? 0xef4444 : c.statusLevel === 'yellow' ? 0xeab308 : 0x22c55e;
      cessna.cgMaterial.color.setHex(statusHex);
      cessna.cgMaterial.emissive.setHex(statusHex);

      // 3. Station load indicators scaled by weight at each fuselage station
      const sumAtArm = (armVal: number) => {
        let sum = 0;
        if (Math.abs(l.additionalEquipmentArm - armVal) < 2) sum += l.additionalEquipmentWeight;
        if (Math.abs(l.otherCargoArm - armVal) < 2) sum += l.otherCargoWeight;
        return sum;
      };

      cessna.stationMarkers.pilot.group.position.x = stationInchesToX(s.pilotArm);
      cessna.stationMarkers.fuel.group.position.x = stationInchesToX(s.fuelArm);
      cessna.stationMarkers.baggage1.group.position.x = stationInchesToX(s.baggageArm);

      const noseW = sumAtArm(15.0);
      const pilotW = l.pilotWeight + l.frontPassengerWeight + sumAtArm(39.0);
      const fuelW = l.fuelWeight;
      const bag1W =
        l.baggageWeight +
        (s.supportsRearPassenger ? l.rearPassengerWeight : 0) +
        sumAtArm(64.0);
      const bag2W = sumAtArm(84.0);

      const applyMarker = (
        marker: { group: THREE.Group; bar: THREE.Mesh },
        weight: number,
        maxRef: number
      ) => {
        const visible = weight > 0.5;
        marker.group.visible = visible;
        if (visible) {
          const h = THREE.MathUtils.clamp(weight / maxRef, 0.15, 1.35);
          marker.bar.scale.y = h;
        }
      };

      applyMarker(cessna.stationMarkers.nose, noseW, 150);
      applyMarker(cessna.stationMarkers.pilot, pilotW, 400);
      applyMarker(cessna.stationMarkers.fuel, fuelW, s.fuelCapacityLbs || 147);
      applyMarker(cessna.stationMarkers.baggage1, bag1W, 140);
      applyMarker(cessna.stationMarkers.baggage2, bag2W, 120);

      // 4. Propeller Physics (smooth spin-up acceleration & spin-down deceleration)
      const targetPropSpeed = ia.engineOn ? PROP_TARGET_RAD_S : 0;
      const propLambda = ia.engineOn ? 1.85 : 0.92;
      propSpeed = THREE.MathUtils.damp(propSpeed, targetPropSpeed, propLambda, dt);
      if (!ia.engineOn && propSpeed < 0.05) {
        propSpeed = 0;
      }
      if (propSpeed > 0) {
        // Positive X rotation: counter-clockwise viewed from nose (clockwise from cockpit)
        cessna.propellerGroup.rotation.x += propSpeed * dt;
        needsMoreFrames = true;
      }
      const blurOpacity = THREE.MathUtils.clamp((propSpeed - 2.0) / 18.0, 0, 0.58);
      cessna.propBlurMaterial.opacity = blurOpacity;
      cessna.propBlurMesh.visible = blurOpacity > 0.01;

      const spinning = propSpeed > 0.12;
      const rpm = Math.round((propSpeed / PROP_TARGET_RAD_S) * PROP_MAX_RPM_DISPLAY);
      const nextStatus: EngineStatusLabel = ia.engineOn
        ? propSpeed > PROP_TARGET_RAD_S * 0.72
          ? 'RUNNING'
          : 'STARTING'
        : spinning
          ? 'STOPPING'
          : 'OFF';
      if (
        (nextStatus !== lastStatusPush || spinning !== lastSpinPush) ||
        (Math.abs(rpm - lastRpmPush) >= 40 && now - lastReadoutPush > 110)
      ) {
        lastStatusPush = nextStatus;
        lastSpinPush = spinning;
        lastRpmPush = rpm;
        lastReadoutPush = now;
        setEngineReadout({ status: nextStatus, spinning, rpm });
      }

      // 5. Interactive Control Surfaces & Dual Yokes (smoothly damped)
      const dampSurface = (cur: number, target: number, lambda: number): number => {
        if (Math.abs(cur - target) < 0.001) return target;
        const next = isSoftwareGl ? target : THREE.MathUtils.damp(cur, target, lambda, dt);
        if (Math.abs(next - target) > 0.001) {
          needsMoreFrames = true;
        }
        return next;
      };

      const targetFlapRad = THREE.MathUtils.degToRad(ia.flapAngle);
      curFlapRad = dampSurface(curFlapRad, targetFlapRad, 5.5);
      cessna.flapLeftPivot.rotation.z = curFlapRad;
      cessna.flapRightPivot.rotation.z = curFlapRad;

      // Differential ailerons: left roll (-1) => left UP (-20°), right DOWN (+20°)
      const ailDeflect = THREE.MathUtils.degToRad(20);
      curAilLeftRad = dampSurface(curAilLeftRad, ia.aileronInput * ailDeflect, 8.5);
      curAilRightRad = dampSurface(curAilRightRad, -ia.aileronInput * ailDeflect, 8.5);
      cessna.aileronLeftPivot.rotation.z = curAilLeftRad;
      cessna.aileronRightPivot.rotation.z = curAilRightRad;

      // Elevator: UP (+1) => trailing edge UP (-22°), DOWN (-1) => trailing edge DOWN (+20°)
      const targetElevRad =
        ia.elevatorInput === 1
          ? -THREE.MathUtils.degToRad(22)
          : ia.elevatorInput === -1
            ? THREE.MathUtils.degToRad(20)
            : 0;
      curElevRad = dampSurface(curElevRad, targetElevRad, 8.5);
      cessna.elevatorPivot.rotation.z = curElevRad;

      // Rudder: Right (+1) => +22° around Y, Left (-1) => -22°
      const targetRudderRad = ia.rudderInput * THREE.MathUtils.degToRad(22);
      curRudderRad = dampSurface(curRudderRad, targetRudderRad, 8.5);
      cessna.rudderPivot.rotation.y = curRudderRad;

      // Linked dual control yokes (roll = rotation.x, pitch = shaft position.x)
      const targetYokeRoll = ia.aileronInput * THREE.MathUtils.degToRad(38);
      curYokeRollRad = dampSurface(curYokeRollRad, targetYokeRoll, 8.5);
      cessna.leftYokePivot.rotation.x = curYokeRollRad;
      cessna.rightYokePivot.rotation.x = curYokeRollRad;

      const targetYokeOffset = ia.elevatorInput === 1 ? -0.11 : ia.elevatorInput === -1 ? 0.11 : 0;
      curYokeOffsetX = dampSurface(curYokeOffsetX, targetYokeOffset, 8.5);
      cessna.leftYokeShaft.position.x = BASE_YOKE_X + curYokeOffsetX;
      cessna.rightYokeShaft.position.x = BASE_YOKE_X + curYokeOffsetX;

      // 6. Landing Gear Ground-Roll Wheel Rotation
      const targetWheelSpeed = ia.groundRoll ? WHEEL_MAIN_TARGET_RAD_S : 0;
      wheelSpeed = THREE.MathUtils.damp(wheelSpeed, targetWheelSpeed, ia.groundRoll ? 2.6 : 1.8, dt);
      if (!ia.groundRoll && wheelSpeed < 0.03) {
        wheelSpeed = 0;
      }
      if (wheelSpeed > 0) {
        // Negative Z rotation rolls wheel top forward (+X)
        const dMain = wheelSpeed * dt;
        cessna.wheels.leftMain.rotation.z -= dMain;
        cessna.wheels.rightMain.rotation.z -= dMain;
        cessna.wheels.nose.rotation.z -= dMain * WHEEL_NOSE_RATIO;
        needsMoreFrames = true;
      }

      // 7. Cockpit Inspection Highlight Fade
      (['instrumentPanel', 'controlYoke', 'seats'] as CockpitPartId[]).forEach((id) => {
        const targetOp = ia.selectedPart === id ? 0.24 : ia.hoveredPart === id ? 0.14 : 0;
        const nextOp = dampSurface(curHighlightOpacity[id], targetOp, 10.0);
        curHighlightOpacity[id] = nextOp;
        cessna.inspectHighlightMats[id].opacity = nextOp;
      });

      // 8. Smooth camera transition for perspective & cockpit focus views
      if (cameraPresetRef.current.transitionActive) {
        const key = cameraPresetRef.current.key;
        if (key === 'cockpit') {
          computeCockpitCameraPose(currentPitchDeg, _targetCamPos, _targetCtrl);
        } else if (CAMERA_PRESETS[key].mode === 'perspective') {
          _targetCamPos.set(...CAMERA_PRESETS[key].pos);
          _targetCtrl.set(...CAMERA_PRESETS[key].target);
        } else {
          cameraPresetRef.current.transitionActive = false;
        }

        if (cameraPresetRef.current.transitionActive) {
          if (isSoftwareGl) {
            perspCamera.position.copy(_targetCamPos);
            perspControls.target.copy(_targetCtrl);
            cameraPresetRef.current.transitionActive = false;
          } else {
            const factor = 1 - Math.exp(-6.5 * dt);
            perspCamera.position.lerp(_targetCamPos, factor);
            perspControls.target.lerp(_targetCtrl, factor);
            if (
              perspCamera.position.distanceTo(_targetCamPos) < 0.03 &&
              perspControls.target.distanceTo(_targetCtrl) < 0.03
            ) {
              perspCamera.position.copy(_targetCamPos);
              perspControls.target.copy(_targetCtrl);
              cameraPresetRef.current.transitionActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }
      }

      return needsMoreFrames;
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const maxDt = isSoftwareGl ? 0.14 : 0.05;
        const dt = Math.min(maxDt, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const animating = syncAircraftVisuals(dt, now);
        const controlsChanged = activeControls.update();
        renderer.render(scene, activeCamera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || animating || (activeControls.enableDamping && controlsChanged)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    // Cockpit hover & click raycasting (throttled to avoid per-pixel overhead)
    let pointerDownX = 0;
    let pointerDownY = 0;
    let isPointerDown = false;
    let lastHoverCheck = 0;

    const pickCockpitPart = (clientX: number, clientY: number): CockpitPartId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, activeCamera);
      const hits = _raycaster.intersectObjects(cessna.inspectables, false);
      if (hits.length > 0) {
        const partId = hits[0].object.userData.cockpitPartId as CockpitPartId | undefined;
        return partId ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isPointerDown) return;
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;
      const part = pickCockpitPart(e.clientX, e.clientY);
      renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
      if (part !== interactiveRef.current.hoveredPart) {
        setHoveredPart(part);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      isPointerDown = false;
      if (dist < 5) {
        const part = pickCockpitPart(e.clientX, e.clientY);
        if (part) {
          setSelectedPart((prev) => (prev === part ? null : part));
        } else if (interactiveRef.current.selectedPart !== null) {
          setSelectedPart(null);
        }
      }
    };

    const onPointerLeave = () => {
      isPointerDown = false;
      renderer.domElement.style.cursor = 'grab';
      if (interactiveRef.current.hoveredPart !== null) {
        setHoveredPart(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onControlsChange = () => requestRender();
    const onControlsStart = () => {
      cameraPresetRef.current.transitionActive = false;
    };
    perspControls.addEventListener('change', onControlsChange);
    perspControls.addEventListener('start', onControlsStart);
    orthoControls.addEventListener('change', onControlsChange);
    orthoControls.addEventListener('start', onControlsStart);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      currentAspect = w / h;

      perspCamera.aspect = currentAspect;
      perspCamera.updateProjectionMatrix();

      const key = cameraPresetRef.current.key;
      const preset = key === 'cockpit' ? CAMERA_PRESETS.side : CAMERA_PRESETS[key];
      updateOrthoFrustum(
        orthoCamera,
        currentAspect,
        preset.orthoSpanWidth,
        preset.orthoSpanHeight
      );

      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      perspControls.removeEventListener('change', onControlsChange);
      perspControls.removeEventListener('start', onControlsStart);
      orthoControls.removeEventListener('change', onControlsChange);
      orthoControls.removeEventListener('start', onControlsStart);
      perspControls.dispose();
      orthoControls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      cessna.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      shadowTex.dispose();
      refLineGeo.dispose();
      refLineMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSelectCamera = (key: CameraPresetKey | 'cockpit') => {
    setActivePreset(key);
    const shouldTransition = key === 'cockpit' || CAMERA_PRESETS[key].mode === 'perspective';
    cameraPresetRef.current = {
      key,
      transitionActive: shouldTransition,
      needsApply: true,
    };
    requestRenderRef.current();
  };

  const handleResetControls = () => {
    setFlapAngle(0);
    setAileronInput(0);
    setElevatorInput(0);
    setRudderInput(0);
    setGroundRoll(false);
    setSelectedPart(null);
  };

  const attitudeColorClass =
    calc.statusLevel === 'red'
      ? 'text-red-400 border-red-500/40 bg-red-950/75'
      : calc.statusLevel === 'yellow'
        ? 'text-amber-300 border-amber-500/40 bg-amber-950/75'
        : 'text-emerald-400 border-emerald-500/40 bg-emerald-950/75';

  const attitudeLabel =
    calc.attitudeCondition === 'TAIL_DOWN'
      ? `TAIL-DOWN (+${calc.pitchDegrees.toFixed(1)}° NOSE UP)`
      : calc.attitudeCondition === 'NOSE_DOWN'
        ? `NOSE-DOWN (${calc.pitchDegrees.toFixed(1)}° NOSE DOWN)`
        : 'LEVEL ATTITUDE (0.0°)';

  const activeCockpitPart = selectedPart ?? hoveredPart;

  const engineBadgeClass =
    engineReadout.status === 'RUNNING'
      ? 'text-emerald-400 border-emerald-500/40 bg-emerald-950/70'
      : engineReadout.status === 'STARTING' || engineReadout.status === 'STOPPING'
        ? 'text-amber-300 border-amber-500/40 bg-amber-950/70'
        : 'text-gray-300 border-[#333333] bg-[#151515]/95';

  return (
    <div className="relative w-full h-[460px] lg:h-[520px] bg-[#0B0B0B] rounded-lg border border-[#333333] overflow-hidden select-none">
      {/* Dedicated empty Three.js mount container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B0B0B]/95 text-sm text-gray-300 z-20">
          WebGL rendering context paused. Restoring 3D Cessna 152 viewport...
        </div>
      )}

      {/* Top-Left Minimal Attitude, CG & Engine Status Readout */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1.5">
        <div className="bg-[#151515]/95 border border-[#333333] rounded px-3 py-1.5 flex items-center gap-3 text-xs">
          <span className="font-mono text-gray-300">
            CG <strong className="text-white tabular-nums">{calc.cg.toFixed(2)}&quot;</strong>
          </span>
          <span className="text-[#444]">|</span>
          <span className="font-mono text-gray-300">
            WT <strong className="text-white tabular-nums">{calc.totalWeight.toFixed(0)} lbs</strong>
          </span>
        </div>
        <div className={`border rounded px-3 py-1 text-xs font-mono font-semibold ${attitudeColorClass}`}>
          {attitudeLabel}
        </div>
        <div
          className={`border rounded px-3 py-1 text-[11px] font-mono flex items-center gap-2 ${engineBadgeClass}`}
        >
          <span>
            ENGINE <strong className="text-white">{engineReadout.status}</strong>
          </span>
          <span className="text-[#444]">|</span>
          <span>
            PROP{' '}
            <strong className={engineReadout.spinning ? 'text-blue-300' : 'text-gray-400'}>
              {engineReadout.spinning ? 'SPINNING' : 'STOPPED'}
            </strong>
          </span>
          {engineReadout.rpm > 0 && (
            <>
              <span className="text-[#444]">|</span>
              <span className="tabular-nums text-gray-200">{engineReadout.rpm} RPM</span>
            </>
          )}
        </div>
      </div>

      {/* Top-Right Legend & Cockpit Inspection Readout */}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2 max-w-[280px]">
        <div className="hidden sm:flex pointer-events-none bg-[#151515]/95 border border-[#333333] rounded px-3 py-1.5 items-center gap-3 text-[11px] text-gray-300 whitespace-nowrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-400 inline-block" />
            Fwd ({calc.activeForwardCgLimit.toFixed(2)}&quot;)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" />
            Aft ({calc.aftCgLimit.toFixed(2)}&quot;)
          </span>
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-gray-400" />
            Orbit · Zoom
          </span>
        </div>

        {activeCockpitPart && (
          <div className="bg-[#151515]/95 border border-blue-500/50 rounded p-2.5 text-xs text-gray-200 shadow-lg w-full">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-semibold text-blue-300">
                {COCKPIT_PART_INFO[activeCockpitPart].label}
              </span>
              {selectedPart === activeCockpitPart && (
                <button
                  type="button"
                  onClick={() => setSelectedPart(null)}
                  className="text-gray-400 hover:text-white p-0.5 rounded"
                  aria-label="Close inspection detail"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-[11px] leading-snug text-gray-300">
              {COCKPIT_PART_INFO[activeCockpitPart].description}
            </p>
          </div>
        )}
      </div>

      {/* Expandable Compact Aircraft Interactive Controls Drawer */}
      {controlsExpanded && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-10 w-[94%] max-w-[780px] bg-[#151515]/95 border border-[#333333] rounded-md p-3 shadow-xl">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#2b2b2b]">
            <span className="text-xs font-semibold text-white tracking-wide uppercase">
              Aircraft Controls &amp; Flight Surfaces
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectCamera('cockpit')}
                className={`px-2 py-1 text-[11px] font-medium rounded border flex items-center gap-1 transition-colors ${
                  activePreset === 'cockpit'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-[#202020] border-[#333333] text-gray-200 hover:bg-[#2a2a2a]'
                }`}
              >
                <Crosshair className="w-3 h-3" />
                Inspect Cockpit
              </button>
              <button
                type="button"
                onClick={handleResetControls}
                className="px-2 py-1 text-[11px] font-medium rounded border border-[#333333] bg-[#202020] text-gray-300 hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                Neutralize Surfaces
              </button>
              <button
                type="button"
                onClick={() => setControlsExpanded(false)}
                className="text-gray-400 hover:text-white p-1 rounded"
                aria-label="Close aircraft controls"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2.5 text-[11px]">
            {/* Engine Power */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Engine</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEngineOn(true)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                    engineOn
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                  }`}
                >
                  ENGINE ON
                </button>
                <button
                  type="button"
                  onClick={() => setEngineOn(false)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors ${
                    !engineOn
                      ? 'bg-red-700 text-white'
                      : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                  }`}
                >
                  ENGINE OFF
                </button>
              </div>
            </div>

            {/* Flaps */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Flaps</span>
              <div className="flex items-center gap-1">
                {([0, 10, 20, 30] as FlapPosition[]).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setFlapAngle(deg)}
                    className={`px-2 py-1 rounded font-mono transition-colors ${
                      flapAngle === deg
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                    }`}
                  >
                    {deg === 0 ? 'UP' : `${deg}°`}
                  </button>
                ))}
              </div>
            </div>

            {/* Landing Gear Ground Roll */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Wheels</span>
              <button
                type="button"
                onClick={() => setGroundRoll((prev) => !prev)}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  groundRoll
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                }`}
              >
                {groundRoll ? 'Ground Roll: ON' : 'Ground Roll: OFF'}
              </button>
            </div>

            {/* Ailerons */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Ailerons</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    [-1, 'Left'],
                    [0, 'Neutral'],
                    [1, 'Right'],
                  ] as Array<[TriInput, string]>
                ).map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setAileronInput(val)}
                    className={`px-2 py-1 rounded transition-colors ${
                      aileronInput === val
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Elevator */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Elevator</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    [1, 'UP'],
                    [0, 'Neutral'],
                    [-1, 'DOWN'],
                  ] as Array<[TriInput, string]>
                ).map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setElevatorInput(val)}
                    className={`px-2 py-1 rounded transition-colors ${
                      elevatorInput === val
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rudder */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-gray-400 font-medium uppercase tracking-wide">Rudder</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    [-1, 'Left'],
                    [0, 'Neutral'],
                    [1, 'Right'],
                  ] as Array<[TriInput, string]>
                ).map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setRudderInput(val)}
                    className={`px-2 py-1 rounded transition-colors ${
                      rudderInput === val
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#202020] border border-[#333333] text-gray-300 hover:bg-[#2a2a2a]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Compact Camera & Quick Interaction Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 bg-[#151515]/95 border border-[#333333] rounded-md p-1 flex items-center gap-1 max-w-[96%] overflow-x-auto">
        <span className="px-2 text-[11px] text-gray-400 font-medium flex items-center gap-1 whitespace-nowrap shrink-0">
          <Eye className="w-3.5 h-3.5 text-blue-400" />
          Camera
        </span>
        {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSelectCamera(key)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              activePreset === key
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-[#242424] hover:text-white'
            }`}
          >
            {CAMERA_PRESETS[key].label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleSelectCamera('perspective')}
          title="Reset to 3/4 Studio View"
          className="px-2 py-1.5 text-xs text-gray-300 hover:text-white hover:bg-[#242424] rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset View
        </button>

        <span className="h-4 w-px bg-[#333333] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={() => setEngineOn((prev) => !prev)}
          title={engineOn ? 'Shut down engine' : 'Start engine'}
          className={`px-2.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
            engineOn
              ? 'bg-emerald-700 text-white hover:bg-emerald-600'
              : 'bg-[#202020] text-gray-200 hover:bg-[#2a2a2a]'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {engineOn ? 'ENGINE ON' : 'ENGINE OFF'}
        </button>

        <button
          type="button"
          onClick={() => setControlsExpanded((prev) => !prev)}
          aria-expanded={controlsExpanded}
          className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
            controlsExpanded
              ? 'bg-blue-600 text-white'
              : 'text-gray-300 hover:bg-[#242424] hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Controls
        </button>
      </div>
    </div>
  );
};
