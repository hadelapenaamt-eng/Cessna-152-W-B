import * as THREE from 'three';

// Scale: 1 Three.js unit = 24 inches (2 feet).
// Datum (0.0 in) = Front face of engine firewall.
// +X = Forward (Nose), -X = Aft (Tail), +Y = Up, +Z = Starboard (Right Wing).
export const INCHES_PER_UNIT = 24;
export const DATUM_REF_INCHES = 65; // Centers the 289" aircraft cleanly near X = 0

export function stationInchesToX(inches: number): number {
  return (DATUM_REF_INCHES - inches) / INCHES_PER_UNIT;
}

export type CockpitPartId = 'instrumentPanel' | 'controlYoke' | 'seats';

export interface CockpitPartInfo {
  id: CockpitPartId;
  label: string;
  description: string;
}

export const COCKPIT_PART_INFO: Record<CockpitPartId, CockpitPartInfo> = {
  instrumentPanel: {
    id: 'instrumentPanel',
    label: 'Instrument Panel',
    description:
      'Primary Six-Pack flight instruments (Airspeed, Attitude, Altimeter, Turn, Heading, VSI), RPM tachometer, and dual Nav/Com avionics.',
  },
  controlYoke: {
    id: 'controlYoke',
    label: 'Control Yokes',
    description:
      'Dual interconnected pilot and copilot control wheels linked to the ailerons (roll) and elevator (pitch) for visual control demonstration.',
  },
  seats: {
    id: 'seats',
    label: 'Front Crew Seats',
    description:
      'Adjustable pilot and front passenger seats (POH station range 33.0"–41.0" aft of datum). Directly affect forward CG position.',
  },
};

export interface Cessna3DHandles {
  rootGroup: THREE.Group;
  aircraftPivot: THREE.Group;
  propellerGroup: THREE.Group;
  propBlurMesh: THREE.Mesh;
  propBlurMaterial: THREE.MeshBasicMaterial;
  aileronLeftPivot: THREE.Group;
  aileronRightPivot: THREE.Group;
  elevatorPivot: THREE.Group;
  rudderPivot: THREE.Group;
  flapLeftPivot: THREE.Group;
  flapRightPivot: THREE.Group;
  leftYokePivot: THREE.Group;
  rightYokePivot: THREE.Group;
  leftYokeShaft: THREE.Group;
  rightYokeShaft: THREE.Group;
  wheels: {
    nose: THREE.Group;
    leftMain: THREE.Group;
    rightMain: THREE.Group;
  };
  inspectables: THREE.Mesh[];
  inspectHighlightMats: Record<CockpitPartId, THREE.MeshStandardMaterial>;
  cgMarkerGroup: THREE.Group;
  fwdLimitBracket: THREE.Group;
  aftLimitBracket: THREE.Group;
  stationMarkers: Record<
    'nose' | 'pilot' | 'fuel' | 'baggage1' | 'baggage2',
    {
      group: THREE.Group;
      bar: THREE.Mesh;
      ring: THREE.Mesh;
    }
  >;
  cgMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function buildCessna152Model(maxAnisotropy = 4): Cessna3DHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const rootGroup = new THREE.Group();
  const aircraftPivot = new THREE.Group();
  // Lateral pitch axis placed at the cabin/wing center (approx Station 45)
  const pivotWorldX = stationInchesToX(45);
  aircraftPivot.position.set(pivotWorldX, 0, 0);
  rootGroup.add(aircraftPivot);

  // Offset aircraftBody inside pivot so world X aligns with stationInchesToX()
  const aircraftBody = new THREE.Group();
  aircraftBody.position.set(-pivotWorldX, 0, 0);
  aircraftPivot.add(aircraftBody);

  // =========================================================================
  // PBR AIRCRAFT MATERIALS
  // =========================================================================
  const hullWhiteMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f9, // Bright aviation gloss white
      metalness: 0.12,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );

  const subtleGrayMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x475569, // Control surface seams, trim, fairings
      metalness: 0.35,
      roughness: 0.48,
    })
  );

  const accentBlueMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x2563eb, // Classic Cessna blue livery stripe
      metalness: 0.22,
      roughness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );

  const chromeAluminumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe2ea, // Polished prop spinner, oleo strut, wheel hubs
      metalness: 0.92,
      roughness: 0.16,
    })
  );

  const propBladeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a313b, // Anodized dark metallic McCauley prop blade
      metalness: 0.78,
      roughness: 0.28,
    })
  );

  const propTipMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.15,
      roughness: 0.35,
    })
  );

  const darkRecessMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111418, // Cowling intakes, interior cockpit floor
      metalness: 0.2,
      roughness: 0.75,
    })
  );

  const seatFabricMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x27303f,
      metalness: 0.05,
      roughness: 0.85,
    })
  );

  const rubberTireMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x16171a,
      metalness: 0.04,
      roughness: 0.9,
    })
  );

  const cockpitGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.05,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const makeMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    return m;
  };

  // =========================================================================
  // 1. LOFTED FUSELAGE (289" long, authentic Cessna 152 stepped cabin & narrow tailcone)
  // =========================================================================
  // Stations use topY, bottomY, halfWidth (hw) to capture the flat-belly,
  // stepped windshield, high-wing roof, and slender tapered tailcone accurately.
  interface FuseProfile {
    x: number;
    topY: number;
    botY: number;
    hw: number;
    squaring: number; // 0.65 = squarish cabin, 1.0 = circular/elliptical nose/tail
  }

  const fuseProfiles: FuseProfile[] = [
    // Nose cowling front (behind spinner at Sta -24")
    { x: stationInchesToX(-24), topY: 0.21, botY: -0.22, hw: 0.26, squaring: 0.92 },
    // Mid cowling (Sta -14")
    { x: stationInchesToX(-14), topY: 0.31, botY: -0.41, hw: 0.54, squaring: 0.82 },
    // Firewall / Datum 0"
    { x: stationInchesToX(0), topY: 0.35, botY: -0.49, hw: 0.72, squaring: 0.74 },
    // Glare shield / Windshield base (Sta 12")
    { x: stationInchesToX(12), topY: 0.36, botY: -0.52, hw: 0.78, squaring: 0.7 },
    // Lower cabin door section (we model cabin below beltline solidly, and upper pillars around windows)
    { x: stationInchesToX(26), topY: 0.28, botY: -0.53, hw: 0.84, squaring: 0.65 },
    { x: stationInchesToX(60), topY: 0.28, botY: -0.52, hw: 0.82, squaring: 0.65 },
    // Aft cabin rear bulkhead (Sta 76")
    { x: stationInchesToX(76), topY: 0.28, botY: -0.46, hw: 0.72, squaring: 0.68 },
    // Omni-Vision rear slope end (Sta 96")
    { x: stationInchesToX(96), topY: 0.31, botY: -0.34, hw: 0.56, squaring: 0.78 },
    // Mid tailcone (Sta 145")
    { x: stationInchesToX(145), topY: 0.24, botY: -0.19, hw: 0.34, squaring: 0.88 },
    // Aft tailcone (Sta 200")
    { x: stationInchesToX(200), topY: 0.18, botY: -0.06, hw: 0.16, squaring: 0.92 },
    // Tailpost (Sta 236")
    { x: stationInchesToX(236), topY: 0.14, botY: 0.0, hw: 0.05, squaring: 0.95 },
  ];

  const fuseGeo = track(buildAsymmetricFuselageGeometry(fuseProfiles, 32));
  const fuseMesh = makeMesh(fuseGeo, hullWhiteMat);
  aircraftBody.add(fuseMesh);

  // Cabin Roof Crown (from windshield top Sta 25" to rear window top Sta 76", meets high wing!)
  const roofProfiles: FuseProfile[] = [
    { x: stationInchesToX(24), topY: 0.82, botY: 0.66, hw: 0.66, squaring: 0.65 },
    { x: stationInchesToX(35), topY: 0.88, botY: 0.68, hw: 0.74, squaring: 0.65 },
    { x: stationInchesToX(62), topY: 0.86, botY: 0.68, hw: 0.72, squaring: 0.65 },
    { x: stationInchesToX(80), topY: 0.7, botY: 0.56, hw: 0.62, squaring: 0.7 },
    { x: stationInchesToX(96), topY: 0.34, botY: 0.24, hw: 0.52, squaring: 0.78 },
  ];
  const roofGeo = track(buildAsymmetricFuselageGeometry(roofProfiles, 24));
  const roofMesh = makeMesh(roofGeo, hullWhiteMat);
  aircraftBody.add(roofMesh);

  // Cabin Window Pillars (Left & Right A-pillars, B-pillars, C-pillars)
  const makePillar = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    radius: number,
    mat: THREE.Material
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const geo = track(new THREE.CylinderGeometry(radius, radius, dir.length(), 10));
    const m = makeMesh(geo, mat);
    m.position.copy(p1).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };

  for (const side of [1, -1]) {
    // Windshield A-pillar (sloped from glare shield Sta 12" up to roof Sta 26")
    aircraftBody.add(
      makePillar(
        new THREE.Vector3(stationInchesToX(12), 0.34, side * 0.72),
        new THREE.Vector3(stationInchesToX(26), 0.76, side * 0.68),
        0.045,
        hullWhiteMat
      )
    );
    // Door post B-pillar (between side door window & Omni-Vision rear window)
    aircraftBody.add(
      makePillar(
        new THREE.Vector3(stationInchesToX(62), 0.25, side * 0.79),
        new THREE.Vector3(stationInchesToX(64), 0.76, side * 0.7),
        0.05,
        hullWhiteMat
      )
    );
    // Rear C-pillar
    aircraftBody.add(
      makePillar(
        new THREE.Vector3(stationInchesToX(76), 0.26, side * 0.69),
        new THREE.Vector3(stationInchesToX(80), 0.66, side * 0.6),
        0.045,
        hullWhiteMat
      )
    );
  }

  // =========================================================================
  // 2. TRANSPARENT COCKPIT WINDSHIELD, SIDE WINDOWS & INTERIOR DETAILS
  // =========================================================================
  // Windshield curved glass loft (from Sta 12" glare shield up to Sta 26" roof)
  const windshieldProfiles: FuseProfile[] = [
    { x: stationInchesToX(12), topY: 0.36, botY: 0.3, hw: 0.74, squaring: 0.74 },
    { x: stationInchesToX(19), topY: 0.58, botY: 0.29, hw: 0.72, squaring: 0.72 },
    { x: stationInchesToX(26), topY: 0.77, botY: 0.29, hw: 0.68, squaring: 0.68 },
  ];
  const windshieldGeo = track(buildUpperGlassShell(windshieldProfiles, 20));
  const windshieldMesh = makeMesh(windshieldGeo, cockpitGlassMat, false, false);
  windshieldMesh.renderOrder = 2;
  aircraftBody.add(windshieldMesh);

  // Side & Omni-Vision Rear Glass Shell (Sta 26" to Sta 92")
  const cabinGlassProfiles: FuseProfile[] = [
    { x: stationInchesToX(26), topY: 0.74, botY: 0.26, hw: 0.77, squaring: 0.68 },
    { x: stationInchesToX(62), topY: 0.74, botY: 0.26, hw: 0.76, squaring: 0.68 },
    { x: stationInchesToX(76), topY: 0.65, botY: 0.27, hw: 0.67, squaring: 0.7 },
    { x: stationInchesToX(92), topY: 0.36, botY: 0.28, hw: 0.54, squaring: 0.78 },
  ];
  const cabinGlassGeo = track(buildUpperGlassShell(cabinGlassProfiles, 24));
  const cabinGlassMesh = makeMesh(cabinGlassGeo, cockpitGlassMat, false, false);
  cabinGlassMesh.renderOrder = 2;
  aircraftBody.add(cabinGlassMesh);

  // Visible Cockpit Interior (Detailed Instrument Panel, Dual Control Yokes, and Two Seats) behind transparent glass
  const panelTex = track(createInstrumentPanelTexture(maxAnisotropy));
  const dashGeo = track(new THREE.BoxGeometry(0.45, 0.34, 1.24));
  const dashMesh = makeMesh(dashGeo, darkRecessMat, false, true);
  dashMesh.position.set(stationInchesToX(17), 0.21, 0);
  aircraftBody.add(dashMesh);

  // Aft-facing textured Six-Pack & Avionics faceplate (visible from behind/side/cockpit view)
  const panelFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: panelTex,
      roughness: 0.45,
      metalness: 0.15,
      emissive: 0x0f172a,
      emissiveMap: panelTex,
      emissiveIntensity: 0.55,
    })
  );
  const panelFaceGeo = track(new THREE.PlaneGeometry(1.18, 0.3));
  const panelFaceMesh = makeMesh(panelFaceGeo, panelFaceMat, false, false);
  panelFaceMesh.position.set(stationInchesToX(17) - 0.23, 0.21, 0);
  panelFaceMesh.rotation.y = -Math.PI / 2;
  aircraftBody.add(panelFaceMesh);

  // Subtle glare-shield lip above instrument panel
  const glareLipGeo = track(new THREE.BoxGeometry(0.5, 0.04, 1.28));
  const glareLipMesh = makeMesh(glareLipGeo, seatFabricMat, false, true);
  glareLipMesh.position.set(stationInchesToX(17) - 0.02, 0.39, 0);
  aircraftBody.add(glareLipMesh);

  // Dual Cessna 152 Ram's-Horn Control Yokes (Pilot left = -Z, Copilot right = +Z)
  const yokeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      metalness: 0.25,
      roughness: 0.55,
    })
  );

  const buildControlYoke = (zOffset: number) => {
    const shaftGroup = new THREE.Group();
    shaftGroup.position.set(stationInchesToX(25.5), 0.14, zOffset);

    const shaftGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.38, 10));
    shaftGeo.rotateZ(Math.PI / 2);
    const shaftMesh = makeMesh(shaftGeo, chromeAluminumMat, false, false);
    shaftMesh.position.set(0.16, 0, 0);
    shaftGroup.add(shaftMesh);

    const wheelPivot = new THREE.Group();
    wheelPivot.position.set(-0.02, 0, 0);

    const hubGeo = track(new THREE.BoxGeometry(0.05, 0.06, 0.16));
    const hub = makeMesh(hubGeo, yokeMat, false, false);
    const gripLGeo = track(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 10));
    const gripL = makeMesh(gripLGeo, yokeMat, false, false);
    gripL.position.set(0, 0.055, -0.095);
    gripL.rotation.x = 0.18;
    const gripR = makeMesh(gripLGeo, yokeMat, false, false);
    gripR.position.set(0, 0.055, 0.095);
    gripR.rotation.x = -0.18;
    const barGeo = track(new THREE.BoxGeometry(0.032, 0.032, 0.21));
    const bar = makeMesh(barGeo, yokeMat, false, false);
    bar.position.set(0, -0.015, 0);
    wheelPivot.add(hub, gripL, gripR, bar);
    shaftGroup.add(wheelPivot);

    aircraftBody.add(shaftGroup);
    return { shaftGroup, wheelPivot };
  };

  const leftYoke = buildControlYoke(-0.3);
  const rightYoke = buildControlYoke(0.3);

  // Pilot & Copilot Front Seats
  const seatHighlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x27303f,
      metalness: 0.05,
      roughness: 0.85,
      emissive: 0x3b82f6,
      emissiveIntensity: 0,
    })
  );
  for (const side of [-0.3, 0.3]) {
    const seatBase = makeMesh(
      track(new THREE.BoxGeometry(0.65, 0.14, 0.44)),
      seatHighlightMat,
      false,
      true
    );
    seatBase.position.set(stationInchesToX(38), -0.05, side);
    const seatBack = makeMesh(
      track(new THREE.BoxGeometry(0.14, 0.56, 0.42)),
      seatHighlightMat,
      false,
      true
    );
    seatBack.position.set(stationInchesToX(46), 0.24, side);
    seatBack.rotation.z = 0.15;
    const headrest = makeMesh(
      track(new THREE.BoxGeometry(0.09, 0.15, 0.22)),
      seatHighlightMat,
      false,
      true
    );
    headrest.position.set(stationInchesToX(48.5), 0.56, side);
    aircraftBody.add(seatBase, seatBack, headrest);
  }

  // Dedicated invisible highlight proxy meshes for smooth cockpit hover/click raycasting
  const makeHighlightMat = () =>
    track(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );

  const inspectHighlightMats: Record<CockpitPartId, THREE.MeshStandardMaterial> = {
    instrumentPanel: makeHighlightMat(),
    controlYoke: makeHighlightMat(),
    seats: makeHighlightMat(),
  };

  const makeProxy = (
    partId: CockpitPartId,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number
  ) => {
    const geo = track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, inspectHighlightMats[partId]);
    mesh.position.set(x, y, z);
    mesh.userData.cockpitPartId = partId;
    mesh.renderOrder = 3;
    aircraftBody.add(mesh);
    return mesh;
  };

  const inspectables: THREE.Mesh[] = [
    makeProxy('instrumentPanel', 0.54, 0.4, 1.3, stationInchesToX(17), 0.22, 0),
    makeProxy('controlYoke', 0.34, 0.28, 1.05, stationInchesToX(25), 0.15, 0),
    makeProxy('seats', 0.85, 0.72, 1.15, stationInchesToX(42), 0.22, 0),
  ];

  // =========================================================================
  // 3. COWLING INTAKES, EXHAUST & LIVERY STRIPES
  // =========================================================================
  // Dual front cooling nostrils on cowling
  const intakeGeo = track(new THREE.BoxGeometry(0.1, 0.16, 0.26));
  for (const side of [-1, 1]) {
    const intake = makeMesh(intakeGeo, darkRecessMat, false, false);
    intake.position.set(stationInchesToX(-22), 0.02, side * 0.24);
    aircraftBody.add(intake);
  }

  // Lower exhaust stack pipe
  const exhaustGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 10));
  const exhaustMesh = makeMesh(exhaustGeo, chromeAluminumMat, true, false);
  exhaustMesh.position.set(stationInchesToX(-4), -0.58, -0.18);
  exhaustMesh.rotation.z = -0.35;
  aircraftBody.add(exhaustMesh);

  // Aviation Blue & Dark Slate Fuselage Cheatline Stripes (contoured flush along sides)
  const stripeGeo = track(buildSideCheatlineGeometry(fuseProfiles));
  const stripeMesh = makeMesh(stripeGeo, accentBlueMat, false, true);
  aircraftBody.add(stripeMesh);

  // =========================================================================
  // 4. PROPELLER & SPINNER (69-inch diameter two-blade McCauley propeller)
  // =========================================================================
  const propellerGroup = new THREE.Group();
  propellerGroup.position.set(stationInchesToX(-24), 0.0, 0);
  aircraftBody.add(propellerGroup);

  // Contoured spinner cone (10 inches long -> 0.42 units forward)
  const spinnerPts = [
    new THREE.Vector2(0.0, 0.44),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.21, 0.18),
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  const spinnerGeo = track(new THREE.LatheGeometry(spinnerPts, 28));
  spinnerGeo.rotateZ(-Math.PI / 2);
  const spinnerMesh = makeMesh(spinnerGeo, chromeAluminumMat);
  propellerGroup.add(spinnerMesh);

  // Two sculpted tapered propeller blades (radius 34.5 in = 1.44 units)
  const propShape = new THREE.Shape();
  propShape.moveTo(0.18, -0.055);
  propShape.bezierCurveTo(0.55, -0.095, 1.05, -0.085, 1.42, -0.042);
  propShape.quadraticCurveTo(1.46, 0.0, 1.42, 0.042);
  propShape.bezierCurveTo(1.05, 0.085, 0.55, 0.095, 0.18, 0.055);
  propShape.closePath();

  const bladeGeo = track(
    new THREE.ExtrudeGeometry(propShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.018);
  // Rotate so span extends along +Y, chord lies in Z, thickness in X
  bladeGeo.rotateZ(Math.PI / 2);
  bladeGeo.rotateY(Math.PI / 2);

  // Yellow tip cap geometry
  const tipCapGeo = track(new THREE.BoxGeometry(0.04, 0.16, 0.105));

  for (const dir of [1, -1]) {
    const bladeHolder = new THREE.Group();
    bladeHolder.position.set(0.14, 0, 0);
    if (dir === -1) bladeHolder.rotation.x = Math.PI;

    const bladeMesh = makeMesh(bladeGeo, propBladeMat);
    bladeMesh.rotation.y = 0.28; // Aerodynamic blade pitch angle

    const tipCap = makeMesh(tipCapGeo, propTipMat, false, false);
    tipCap.position.set(0, 1.35, 0);
    tipCap.rotation.y = 0.28;

    bladeHolder.add(bladeMesh, tipCap);
    propellerGroup.add(bladeHolder);
  }

  // Subtle spinning propeller motion blur disc (opacity driven by angular velocity)
  const propBlurTex = track(createPropBlurTexture(maxAnisotropy));
  const propBlurGeo = track(new THREE.CircleGeometry(1.44, 48));
  propBlurGeo.rotateY(Math.PI / 2);
  const propBlurMaterial = track(
    new THREE.MeshBasicMaterial({
      map: propBlurTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const propBlurMesh = new THREE.Mesh(propBlurGeo, propBlurMaterial);
  propBlurMesh.position.set(0.15, 0, 0);
  propBlurMesh.renderOrder = 4;
  propellerGroup.add(propBlurMesh);

  // =========================================================================
  // 5. HIGH-MOUNTED WING (400" span = ±8.33 units, NACA 2412 cambered airfoil)
  // =========================================================================
  const wingLeadingX = stationInchesToX(22); // Sta 22" (+1.79)
  const wingTrailingX = stationInchesToX(81); // Sta 81" (-0.67)
  const wingChord = wingLeadingX - wingTrailingX; // ~2.46 units (59 inches)
  const wingRootY = 0.78;
  const halfSpan = 8.33; // 200 in per side = 33 ft 4 in total wingspan

  // Normalized cambered airfoil (0 = trailing edge, 1 = leading edge, scaled by chord)
  const airfoilPts: Array<[number, number]> = [
    [1.0, 0.01], // Leading edge
    [0.97, 0.045],
    [0.9, 0.075],
    [0.75, 0.095], // Max upper camber ~25% chord
    [0.55, 0.088],
    [0.3, 0.06],
    [0.0, 0.008], // Trailing edge top
    [0.0, -0.006], // Trailing edge bottom
    [0.35, -0.014],
    [0.72, -0.024],
    [0.93, -0.02],
    [1.0, 0.01],
  ];
  const airfoilShape = new THREE.Shape();
  airfoilPts.forEach(([cx, cy], idx) => {
    const px = wingTrailingX + cx * wingChord;
    const py = cy * wingChord;
    if (idx === 0) airfoilShape.moveTo(px, py);
    else airfoilShape.lineTo(px, py);
  });

  // Build right wing (+Z) with authentic Cessna 152 planform:
  // Constant chord from Z=0 to Z=3.6, then tapered from Z=3.6 to Z=8.33 (tip chord 67%)
  const buildWingSideGeo = (sideSign: 1 | -1): THREE.BufferGeometry => {
    const spanSteps = 16;
    const geo = new THREE.ExtrudeGeometry(airfoilShape, {
      depth: halfSpan,
      steps: spanSteps,
      bevelEnabled: false,
    });

    const pos = geo.attributes.position;
    const quarterChordX = wingLeadingX - wingChord * 0.25;
    for (let i = 0; i < pos.count; i++) {
      const zRaw = pos.getZ(i); // 0 to halfSpan
      const t = THREE.MathUtils.clamp(zRaw / halfSpan, 0, 1);

      let chordScale = 1.0;
      if (t > 0.43) {
        const taperT = (t - 0.43) / 0.57;
        chordScale = THREE.MathUtils.lerp(1.0, 0.66, taperT);
        // Rounded wingtip cap at very end
        if (t > 0.96) {
          const tipT = (t - 0.96) / 0.04;
          chordScale *= THREE.MathUtils.lerp(1.0, 0.85, tipT);
        }
      }

      const x = pos.getX(i);
      const y = pos.getY(i);
      const newX = quarterChordX + (x - quarterChordX) * chordScale;
      const newY = y * THREE.MathUtils.lerp(1.0, 0.72, Math.max(0, (t - 0.43) / 0.57)) + t * 0.14; // 1 deg dihedral!
      pos.setXYZ(i, newX, newY, zRaw * sideSign);
    }

    // Reverse triangle winding when mirrored to -Z so normals point outward
    if (sideSign === -1) {
      if (geo.index) {
        const idx = geo.index;
        for (let i = 0; i < idx.count; i += 3) {
          const b = idx.getX(i + 1);
          const c = idx.getX(i + 2);
          idx.setX(i + 1, c);
          idx.setX(i + 2, b);
        }
      } else {
        for (let i = 0; i < pos.count; i += 3) {
          const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
          const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
          pos.setXYZ(i + 1, x2, y2, z2);
          pos.setXYZ(i + 2, x1, y1, z1);
        }
      }
    }

    geo.computeVertexNormals();
    return geo;
  };

  const rightWingMesh = makeMesh(track(buildWingSideGeo(1)), hullWhiteMat);
  rightWingMesh.position.set(0, wingRootY, 0);
  const leftWingMesh = makeMesh(track(buildWingSideGeo(-1)), hullWhiteMat);
  leftWingMesh.position.set(0, wingRootY, 0);
  aircraftBody.add(rightWingMesh, leftWingMesh);

  // Subtle wingtip fairings & navigation lights (Port Red / Starboard Green)
  const navGeo = track(new THREE.SphereGeometry(0.055, 12, 12));
  const navPortMat = track(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.75 })
  );
  const navStbdMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.75 })
  );
  const wingtipLeadX = wingLeadingX - wingChord * 0.25 + wingChord * 0.25 * 0.62;
  const navL = makeMesh(navGeo, navPortMat, false, false);
  navL.position.set(wingtipLeadX, wingRootY + 0.16, -halfSpan - 0.03);
  const navR = makeMesh(navGeo, navStbdMat, false, false);
  navR.position.set(wingtipLeadX, wingRootY + 0.16, halfSpan + 0.03);
  aircraftBody.add(navL, navR);

  // =========================================================================
  // 5B. INTERACTIVE HINGED FLAPS (UP, 10°, 20°, 30°) & DIFFERENTIAL AILERONS
  // =========================================================================
  const controlTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.35,
      roughness: 0.35,
    })
  );

  // Flaps (inboard constant-chord trailing edge: |z| = 0.85 to 3.55, chord = 0.56)
  const buildFlapAssembly = (sideSign: 1 | -1) => {
    const span = 2.7;
    const zCenter = sideSign * 2.2;
    const tMid = Math.abs(zCenter) / halfSpan;
    const hingeX = wingTrailingX + 0.48;
    const hingeY = wingRootY + 0.025 + tMid * 0.14;

    const mount = new THREE.Group();
    mount.position.set(hingeX, hingeY, zCenter);
    mount.rotation.x = sideSign * -0.0168;

    const pivot = new THREE.Group();
    mount.add(pivot);

    const flapGeo = track(new THREE.BoxGeometry(0.56, 0.058, span));
    flapGeo.translate(-0.28, 0, 0); // Extend aft from hinge line
    const flapMesh = makeMesh(flapGeo, hullWhiteMat);
    const flapEdge = makeMesh(
      track(new THREE.BoxGeometry(0.032, 0.066, span + 0.012)),
      subtleGrayMat,
      false,
      false
    );
    flapEdge.position.set(-0.015, 0, 0);
    const flapLip = makeMesh(
      track(new THREE.BoxGeometry(0.042, 0.032, span)),
      controlTrimMat,
      false,
      false
    );
    flapLip.position.set(-0.54, 0.005, 0);

    pivot.add(flapMesh, flapEdge, flapLip);
    aircraftBody.add(mount);
    return pivot;
  };

  const flapRightPivot = buildFlapAssembly(1);
  const flapLeftPivot = buildFlapAssembly(-1);

  // Ailerons (outboard tapered trailing edge: |z| = 3.85 to 7.60)
  const buildAileronAssembly = (sideSign: 1 | -1) => {
    const quarterChordX = wingLeadingX - wingChord * 0.25;
    const getTrailingAtZ = (zAbs: number) => {
      const t = THREE.MathUtils.clamp(zAbs / halfSpan, 0, 1);
      const chordScale = t > 0.43 ? THREE.MathUtils.lerp(1.0, 0.66, (t - 0.43) / 0.57) : 1.0;
      return quarterChordX + (wingTrailingX - quarterChordX) * chordScale;
    };

    const zInner = 3.85;
    const zOuter = 7.6;
    const span = zOuter - zInner;
    const zMid = (zInner + zOuter) * 0.5;
    const xInner = getTrailingAtZ(zInner) + 0.34;
    const xOuter = getTrailingAtZ(zOuter) + 0.28;
    const xMid = (xInner + xOuter) * 0.5;
    const tMid = zMid / halfSpan;
    const yMid = wingRootY + 0.025 + tMid * 0.14;

    const mount = new THREE.Group();
    mount.position.set(xMid, yMid, sideSign * zMid);
    const sweepAngle = Math.atan2(xOuter - xInner, zOuter - zInner);
    mount.rotation.y = sideSign * sweepAngle;
    mount.rotation.x = sideSign * -0.0168;

    const pivot = new THREE.Group();
    mount.add(pivot);

    const ailGeo = track(new THREE.BoxGeometry(0.42, 0.052, span));
    ailGeo.translate(-0.21, 0, 0); // Extend aft from hinge line
    const ailMesh = makeMesh(ailGeo, hullWhiteMat);
    const ailHingeTrim = makeMesh(
      track(new THREE.BoxGeometry(0.032, 0.058, span + 0.012)),
      subtleGrayMat,
      false,
      false
    );
    ailHingeTrim.position.set(-0.015, 0, 0);
    const ailTipTrim = makeMesh(
      track(new THREE.BoxGeometry(0.042, 0.028, span)),
      controlTrimMat,
      false,
      false
    );
    ailTipTrim.position.set(-0.4, 0.004, 0);

    pivot.add(ailMesh, ailHingeTrim, ailTipTrim);
    aircraftBody.add(mount);
    return pivot;
  };

  const aileronRightPivot = buildAileronAssembly(1);
  const aileronLeftPivot = buildAileronAssembly(-1);

  // =========================================================================
  // 6. STREAMLINED WING LIFT STRUTS (Iconic Cessna single strut per side)
  // =========================================================================
  const buildStrut = (start: THREE.Vector3, end: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const geo = track(new THREE.CylinderGeometry(0.038, 0.044, len, 12));
    // Flatten slightly along Z/X for aerodynamic strut cross-section
    geo.scale(1.4, 1.0, 0.65);
    const m = makeMesh(geo, hullWhiteMat);
    m.position.copy(start).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };

  for (const side of [-1, 1]) {
    const strutStart = new THREE.Vector3(stationInchesToX(44), -0.44, side * 0.72);
    const strutEnd = new THREE.Vector3(stationInchesToX(42), wingRootY + 0.04, side * 3.9);
    aircraftBody.add(buildStrut(strutStart, strutEnd));

    // Small cuff fairing at strut-to-wing junction
    const cuffGeo = track(new THREE.BoxGeometry(0.24, 0.08, 0.16));
    const cuff = makeMesh(cuffGeo, subtleGrayMat, false, false);
    cuff.position.copy(strutEnd);
    aircraftBody.add(cuff);
  }

  // =========================================================================
  // 7. SWEPT VERTICAL STABILIZER, DORSAL FIN & HORIZONTAL STABILIZER
  // =========================================================================
  // Vertical Stabilizer & Rudder (with dorsal fillet sweeping cleanly onto tailcone)
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(stationInchesToX(162), 0.18); // Dorsal fin root on tailcone
  vTailShape.lineTo(stationInchesToX(194), 0.44); // Fin leading edge inflection
  vTailShape.lineTo(stationInchesToX(220), 2.38); // Fin tip front
  vTailShape.quadraticCurveTo(
    stationInchesToX(234),
    2.48,
    stationInchesToX(246),
    2.36
  ); // Smooth rounded Cessna fin tip
  vTailShape.lineTo(stationInchesToX(254), 0.14); // Rudder trailing edge base
  vTailShape.lineTo(stationInchesToX(236), 0.04); // Tailcone end
  vTailShape.closePath();

  const vTailGeo = track(
    new THREE.ExtrudeGeometry(vTailShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 3,
    })
  );
  vTailGeo.translate(0, 0, -0.04);
  const vTailMesh = makeMesh(vTailGeo, hullWhiteMat);
  aircraftBody.add(vTailMesh);

  // Interactive Hinged Rudder attached to vertical fin trailing edge
  const rudderMount = new THREE.Group();
  rudderMount.position.set(stationInchesToX(238), 1.24, 0);
  rudderMount.rotation.z = 0.21; // Match vertical fin sweep angle
  const rudderPivot = new THREE.Group();
  rudderMount.add(rudderPivot);

  const rudderShape = new THREE.Shape();
  rudderShape.moveTo(0.0, -1.04);
  rudderShape.lineTo(0.0, 1.06);
  rudderShape.lineTo(-0.46, 1.0);
  rudderShape.lineTo(-0.62, -1.02);
  rudderShape.closePath();
  const rudderGeo = track(
    new THREE.ExtrudeGeometry(rudderShape, {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  rudderGeo.translate(0, 0, -0.034);
  const rudderMesh = makeMesh(rudderGeo, hullWhiteMat);
  const rudderTrim = makeMesh(
    track(new THREE.BoxGeometry(0.03, 2.1, 0.1)),
    subtleGrayMat,
    false,
    false
  );
  const rudderTrailAccent = makeMesh(
    track(new THREE.BoxGeometry(0.04, 1.98, 0.088)),
    controlTrimMat,
    false,
    false
  );
  rudderTrailAccent.position.set(-0.54, 0.0, 0);
  rudderTrailAccent.rotation.z = -0.078;
  rudderPivot.add(rudderMesh, rudderTrim, rudderTrailAccent);
  aircraftBody.add(rudderMount);

  // Horizontal Stabilizer & Interactive Hinged Elevator (120" span = ±2.50 units)
  const hStabHalfSpan = 2.5;
  const hRootLead = stationInchesToX(202);
  const hRootTrail = stationInchesToX(248);
  const hTipLead = stationInchesToX(218);
  const hTipTrail = stationInchesToX(246);
  const hHingeX = stationInchesToX(233); // Hinge line along aft stabilizer edge

  const hStabShape = new THREE.Shape();
  hStabShape.moveTo(hRootLead, 0);
  hStabShape.lineTo(hTipLead, hStabHalfSpan);
  hStabShape.quadraticCurveTo(
    (hTipLead + hHingeX) * 0.5,
    hStabHalfSpan + 0.06,
    hHingeX,
    hStabHalfSpan
  );
  hStabShape.lineTo(hHingeX, -hStabHalfSpan);
  hStabShape.quadraticCurveTo(
    (hTipLead + hHingeX) * 0.5,
    -hStabHalfSpan - 0.06,
    hTipLead,
    -hStabHalfSpan
  );
  hStabShape.closePath();

  const hStabGeo = track(
    new THREE.ExtrudeGeometry(hStabShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  hStabGeo.translate(0, 0, -0.0275);
  hStabGeo.rotateX(Math.PI / 2);
  const hStabMesh = makeMesh(hStabGeo, hullWhiteMat);
  hStabMesh.position.set(0, 0.16, 0);
  aircraftBody.add(hStabMesh);

  // Interactive Hinged Elevator (Left & Right halves joined across torque tube)
  const elevatorPivot = new THREE.Group();
  elevatorPivot.position.set(hHingeX, 0.16, 0);
  const elevChord = hHingeX - hRootTrail; // positive depth extending aft (-X)
  for (const side of [-1, 1]) {
    const elevHalfGeo = track(new THREE.BoxGeometry(elevChord, 0.052, 2.26));
    elevHalfGeo.translate(-elevChord * 0.5, 0, side * 1.29);
    const elevMesh = makeMesh(elevHalfGeo, hullWhiteMat);
    const elevHingeBar = makeMesh(
      track(new THREE.BoxGeometry(0.032, 0.06, 2.26)),
      subtleGrayMat,
      false,
      false
    );
    elevHingeBar.position.set(-0.01, 0, side * 1.29);
    const elevEdge = makeMesh(
      track(new THREE.BoxGeometry(0.04, 0.035, 2.26)),
      controlTrimMat,
      false,
      false
    );
    elevEdge.position.set(-elevChord + 0.02, 0, side * 1.29);
    elevatorPivot.add(elevMesh, elevHingeBar, elevEdge);
  }
  aircraftBody.add(elevatorPivot);

  // =========================================================================
  // 8. TRICYCLE LANDING GEAR (Proper ground clearance, struts, axles & tires)
  // =========================================================================
  // Ground level when level is at y = -1.84 (giving prop 0.40 units / ~9.6 in clearance!)
  const buildTireWheel = (tireRadius: number, tubeRadius: number) => {
    const wheelGroup = new THREE.Group();
    // Rubber tire using TorusGeometry
    const tireGeo = track(new THREE.TorusGeometry(tireRadius - tubeRadius, tubeRadius, 14, 28));
    const tireMesh = makeMesh(tireGeo, rubberTireMat);
    // Hub rim
    const hubRadius = tireRadius - tubeRadius * 1.4;
    const hubGeo = track(
      new THREE.CylinderGeometry(hubRadius, hubRadius, tubeRadius * 1.35, 20)
    );
    hubGeo.rotateX(Math.PI / 2);
    const hubMesh = makeMesh(hubGeo, chromeAluminumMat);
    // Subtle hub spokes/lugs so wheel rotation is clearly visible during ground-roll demo
    const spokeGeo = track(new THREE.BoxGeometry(hubRadius * 1.65, 0.022, tubeRadius * 1.46));
    const spokeA = makeMesh(spokeGeo, subtleGrayMat, false, false);
    const spokeB = makeMesh(spokeGeo, subtleGrayMat, false, false);
    spokeB.rotation.z = Math.PI / 2;
    wheelGroup.add(tireMesh, hubMesh, spokeA, spokeB);
    return wheelGroup;
  };

  // Nose Landing Gear (Firewall mounted at Sta 0", angles forward to axle at Sta -10", y = -1.62)
  const noseAttach = new THREE.Vector3(stationInchesToX(0), -0.45, 0);
  const noseAxle = new THREE.Vector3(stationInchesToX(-10), -1.62, 0);
  const noseDir = new THREE.Vector3().subVectors(noseAxle, noseAttach);
  const noseStrutGeo = track(new THREE.CylinderGeometry(0.055, 0.045, noseDir.length(), 14));
  const noseStrutMesh = makeMesh(noseStrutGeo, hullWhiteMat);
  noseStrutMesh.position.copy(noseAttach).addScaledVector(noseDir, 0.5);
  noseStrutMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), noseDir.clone().normalize());
  aircraftBody.add(noseStrutMesh);

  // Lower chrome oleo inner piston
  const noseOleoGeo = track(new THREE.CylinderGeometry(0.034, 0.034, 0.42, 12));
  const noseOleo = makeMesh(noseOleoGeo, chromeAluminumMat);
  noseOleo.position.copy(noseAxle).addScaledVector(noseDir.clone().normalize(), -0.22);
  noseOleo.quaternion.copy(noseStrutMesh.quaternion);
  aircraftBody.add(noseOleo);

  const noseWheel = buildTireWheel(0.22, 0.075);
  noseWheel.position.copy(noseAxle);
  aircraftBody.add(noseWheel);

  const mainWheels: THREE.Group[] = [];

  // Main Landing Gear (Swept spring-steel legs from Sta 50", y=-0.46, z=±0.68 to Sta 58", y=-1.57, z=±1.85)
  for (const side of [-1, 1]) {
    const mainAttach = new THREE.Vector3(stationInchesToX(50), -0.45, side * 0.66);
    const mainAxle = new THREE.Vector3(stationInchesToX(58), -1.57, side * 1.85);
    const mainDir = new THREE.Vector3().subVectors(mainAxle, mainAttach);
    const mainLen = mainDir.length();

    const legGeo = track(new THREE.CylinderGeometry(0.042, 0.052, mainLen, 12));
    legGeo.scale(1.5, 1.0, 0.65); // Tapered flat-oval spring steel leg
    const legMesh = makeMesh(legGeo, hullWhiteMat);
    legMesh.position.copy(mainAttach).addScaledVector(mainDir, 0.5);
    legMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mainDir.clone().normalize());
    aircraftBody.add(legMesh);

    const mainWheel = buildTireWheel(0.27, 0.095);
    mainWheel.position.set(mainAxle.x, mainAxle.y, mainAxle.z + side * 0.06);
    aircraftBody.add(mainWheel);
    mainWheels.push(mainWheel);

    // Axle stub
    const axleGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10));
    axleGeo.rotateX(Math.PI / 2);
    const axleMesh = makeMesh(axleGeo, chromeAluminumMat);
    axleMesh.position.set(mainAxle.x, mainAxle.y, mainAxle.z + side * 0.02);
    aircraftBody.add(axleMesh);
  }

  // =========================================================================
  // 9. WEIGHT & BALANCE DATUM RAIL, CG PRISM & STATION MARKERS
  // =========================================================================
  const datumBarGroup = new THREE.Group();
  datumBarGroup.position.set(0, -2.6, 0);
  rootGroup.add(datumBarGroup);

  const railGeo = track(new THREE.BoxGeometry(9.6, 0.035, 0.05));
  const railMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
  );
  const railMesh = makeMesh(railGeo, railMat, false, false);
  railMesh.position.set(stationInchesToX(45), 0, 0);
  datumBarGroup.add(railMesh);

  const limitMatFwd = track(
    new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.6 })
  );
  const limitMatAft = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.6 })
  );
  const bracketGeo = track(new THREE.BoxGeometry(0.055, 0.32, 0.5));

  const fwdLimitBracket = new THREE.Group();
  fwdLimitBracket.add(makeMesh(bracketGeo, limitMatFwd, false, false));
  fwdLimitBracket.position.set(stationInchesToX(32.0), 0.12, 0);
  datumBarGroup.add(fwdLimitBracket);

  const aftLimitBracket = new THREE.Group();
  aftLimitBracket.add(makeMesh(bracketGeo, limitMatAft, false, false));
  aftLimitBracket.position.set(stationInchesToX(36.5), 0.12, 0);
  datumBarGroup.add(aftLimitBracket);

  const cgMaterial = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.85,
      metalness: 0.25,
      roughness: 0.2,
    })
  );
  const cgMarkerGroup = new THREE.Group();
  const cgConeGeo = track(new THREE.ConeGeometry(0.14, 0.32, 4));
  const cgCone = makeMesh(cgConeGeo, cgMaterial, false, false);
  cgCone.position.set(0, 0.22, 0);
  const cgRingGeo = track(new THREE.TorusGeometry(0.2, 0.025, 10, 28));
  cgRingGeo.rotateY(Math.PI / 2);
  const cgRing = makeMesh(cgRingGeo, cgMaterial, false, false);
  cgRing.position.set(0, 2.6, 0);
  cgMarkerGroup.add(cgCone, cgRing);
  datumBarGroup.add(cgMarkerGroup);

  // Station load indicators attached to aircraftBody (move with aircraft pitch)
  const makeStationMarker = (inches: number, yPos: number, colorHex: number) => {
    const group = new THREE.Group();
    group.position.set(stationInchesToX(inches), yPos, 0);

    const mat = track(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.3,
      })
    );
    const ringGeo = track(new THREE.TorusGeometry(0.12, 0.02, 8, 24));
    ringGeo.rotateX(Math.PI / 2);
    const ring = makeMesh(ringGeo, mat, false, false);

    const barGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 12));
    barGeo.translate(0, 0.45, 0);
    const bar = makeMesh(barGeo, mat, false, false);

    group.add(ring, bar);
    aircraftBody.add(group);
    return { group, bar, ring };
  };

  const stationMarkers = {
    nose: makeStationMarker(15.0, 0.44, 0x06b6d4),
    pilot: makeStationMarker(39.0, 0.96, 0x3b82f6),
    fuel: makeStationMarker(42.0, 1.05, 0xf59e0b),
    baggage1: makeStationMarker(64.0, 0.88, 0x10b981),
    baggage2: makeStationMarker(84.0, 0.65, 0xa855f7),
  };

  return {
    rootGroup,
    aircraftPivot,
    propellerGroup,
    propBlurMesh,
    propBlurMaterial,
    aileronLeftPivot,
    aileronRightPivot,
    elevatorPivot,
    rudderPivot,
    flapLeftPivot,
    flapRightPivot,
    leftYokePivot: leftYoke.wheelPivot,
    rightYokePivot: rightYoke.wheelPivot,
    leftYokeShaft: leftYoke.shaftGroup,
    rightYokeShaft: rightYoke.shaftGroup,
    wheels: {
      nose: noseWheel,
      leftMain: mainWheels[0],
      rightMain: mainWheels[1],
    },
    inspectables,
    inspectHighlightMats,
    cgMarkerGroup,
    fwdLimitBracket,
    aftLimitBracket,
    stationMarkers,
    cgMaterial,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

interface FuseProfile {
  x: number;
  topY: number;
  botY: number;
  hw: number;
  squaring: number;
}

function buildAsymmetricFuselageGeometry(
  profiles: FuseProfile[],
  radialSegs: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < profiles.length; s++) {
    const p = profiles[s];
    const centerY = (p.topY + p.botY) * 0.5;
    const halfH = (p.topY - p.botY) * 0.5;
    for (let r = 0; r <= radialSegs; r++) {
      const theta = (r / radialSegs) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const ry = Math.sign(sin) * Math.pow(Math.abs(sin), p.squaring) * halfH;
      const rz = Math.sign(cos) * Math.pow(Math.abs(cos), p.squaring) * p.hw;
      positions.push(p.x, centerY + ry, rz);
    }
  }

  const stride = radialSegs + 1;
  for (let s = 0; s < profiles.length - 1; s++) {
    for (let r = 0; r < radialSegs; r++) {
      const a = s * stride + r;
      const b = (s + 1) * stride + r;
      const c = (s + 1) * stride + (r + 1);
      const d = s * stride + (r + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap front & rear ends
  const firstCenterIdx = positions.length / 3;
  const p0 = profiles[0];
  positions.push(p0.x, (p0.topY + p0.botY) * 0.5, 0);
  for (let r = 0; r < radialSegs; r++) {
    indices.push(firstCenterIdx, r + 1, r);
  }

  const lastStart = (profiles.length - 1) * stride;
  const lastCenterIdx = positions.length / 3;
  const pLast = profiles[profiles.length - 1];
  positions.push(pLast.x, (pLast.topY + pLast.botY) * 0.5, 0);
  for (let r = 0; r < radialSegs; r++) {
    indices.push(lastCenterIdx, lastStart + r, lastStart + r + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildUpperGlassShell(profiles: FuseProfile[], arcSegs: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < profiles.length; s++) {
    const p = profiles[s];
    const halfH = p.topY - p.botY;
    for (let r = 0; r <= arcSegs; r++) {
      const theta = (r / arcSegs) * Math.PI; // 0 to PI (upper half arch)
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const ry = Math.pow(Math.abs(sin), p.squaring) * halfH;
      const rz = Math.sign(cos) * Math.pow(Math.abs(cos), p.squaring) * p.hw;
      positions.push(p.x, p.botY + ry, rz);
    }
  }

  const stride = arcSegs + 1;
  for (let s = 0; s < profiles.length - 1; s++) {
    for (let r = 0; r < arcSegs; r++) {
      const a = s * stride + r;
      const b = (s + 1) * stride + r;
      const c = (s + 1) * stride + (r + 1);
      const d = s * stride + (r + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSideCheatlineGeometry(profiles: FuseProfile[]): THREE.BufferGeometry {
  // Creates a contoured blue stripe along both left and right sides of the fuselage
  const positions: number[] = [];
  const indices: number[] = [];
  const bandMinT = -0.18; // Slightly below mid-side
  const bandMaxT = 0.08;

  for (const sideSign of [1, -1]) {
    const baseVertex = positions.length / 3;
    for (let s = 0; s < profiles.length; s++) {
      const p = profiles[s];
      const centerY = (p.topY + p.botY) * 0.5;
      const halfH = (p.topY - p.botY) * 0.5;
      const yLow = centerY + bandMinT * halfH;
      const yHigh = centerY + bandMaxT * halfH;
      const zOut = sideSign * (p.hw + 0.008);
      positions.push(p.x, yLow, zOut);
      positions.push(p.x, yHigh, zOut);
    }

    for (let s = 0; s < profiles.length - 1; s++) {
      const a = baseVertex + s * 2;
      const b = baseVertex + s * 2 + 1;
      const c = baseVertex + (s + 1) * 2 + 1;
      const d = baseVertex + (s + 1) * 2;
      if (sideSign === 1) {
        indices.push(a, b, d);
        indices.push(b, c, d);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPropBlurTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;

  ctx.clearRect(0, 0, size, size);

  // Subtle translucent swept rotor disc
  const rad = ctx.createRadialGradient(cx, cy, r * 0.14, cx, cy, r);
  rad.addColorStop(0, 'rgba(200, 210, 224, 0.05)');
  rad.addColorStop(0.28, 'rgba(148, 163, 184, 0.22)');
  rad.addColorStop(0.84, 'rgba(100, 116, 139, 0.18)');
  rad.addColorStop(0.89, 'rgba(250, 204, 21, 0.55)'); // Yellow safety tip blur ring
  rad.addColorStop(0.98, 'rgba(250, 204, 21, 0.15)');
  rad.addColorStop(1, 'rgba(250, 204, 21, 0.0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Two opposing feathered blade motion-streak arcs
  for (const baseAngle of [0, Math.PI]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(baseAngle);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.075;
      const alpha = 0.24 - Math.abs(i) * 0.03;
      ctx.strokeStyle = `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 10 - Math.abs(i);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
      ctx.lineTo(Math.cos(a) * r * 0.87, Math.sin(a) * r * 0.87);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 204, 21, ${(alpha * 1.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.87, Math.sin(a) * r * 0.87);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createInstrumentPanelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 140;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Matte black Cessna panel background
  ctx.fillStyle = '#0f1217';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const drawGauge = (
    cx: number,
    cy: number,
    radius: number,
    label: string,
    mode: 'asi' | 'ai' | 'alt' | 'tc' | 'hi' | 'vsi' | 'rpm'
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#090b0f';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#64748b';
    ctx.stroke();

    if (mode === 'ai') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius - 3, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-radius, -radius, radius * 2, radius);
      ctx.fillStyle = '#713f12';
      ctx.fillRect(-radius, 0, radius * 2, radius);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-radius, 0);
      ctx.lineTo(radius, 0);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.restore();
    } else if (mode === 'tc') {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(11, -2);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 2);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-10, 9, 20, 5);
    } else {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.strokeStyle = i % 3 === 0 ? '#f8fafc' : '#94a3b8';
        ctx.lineWidth = i % 3 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (radius - 7), Math.sin(a) * (radius - 7));
        ctx.lineTo(Math.cos(a) * (radius - 3), Math.sin(a) * (radius - 3));
        ctx.stroke();
      }
      ctx.strokeStyle = mode === 'asi' ? '#22c55e' : mode === 'rpm' ? '#f59e0b' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const needleA = mode === 'alt' ? -1.1 : mode === 'rpm' ? -2.2 : mode === 'hi' ? -Math.PI / 2 : -1.8;
      ctx.lineTo(Math.cos(needleA) * (radius - 6), Math.sin(needleA) * (radius - 6));
      ctx.stroke();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, radius - 9);
    ctx.restore();
  };

  // Pilot Six-Pack (Left side)
  const r = 24;
  drawGauge(52, 42, r, 'ASI', 'asi');
  drawGauge(112, 42, r, 'ATT', 'ai');
  drawGauge(172, 42, r, 'ALT', 'alt');
  drawGauge(52, 100, r, 'TRN', 'tc');
  drawGauge(112, 100, r, 'HDG', 'hi');
  drawGauge(172, 100, r, 'VSI', 'vsi');

  // Center Avionics Radio Stack (COM/NAV + Transponder)
  ctx.fillStyle = '#141820';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.fillRect(216, 18, 126, 106);
  ctx.strokeRect(216, 18, 126, 106);
  for (let i = 0; i < 3; i++) {
    const ry = 26 + i * 32;
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(224, ry, 110, 24);
    ctx.fillStyle = i === 2 ? '#f59e0b' : '#ef4444';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(i === 0 ? '118.50  121.90' : i === 1 ? '113.40  110.20' : 'XPDR  1200', 232, ry + 15);
  }

  // Right side engine tachometer + gauges
  drawGauge(386, 44, 22, 'RPM', 'rpm');
  drawGauge(446, 44, 20, 'OIL', 'asi');
  drawGauge(386, 98, 18, 'L-F', 'hi');
  drawGauge(446, 98, 18, 'R-F', 'hi');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

