import * as THREE from 'three';
import type {
  ElevationGridData,
  GridLayout,
  LatLngPoint,
  QuadPolygon,
  ZoneId,
} from '@/types/scene';

export interface WorldPoint2D {
  x: number;
  z: number;
}

export type WorldQuad = [WorldPoint2D, WorldPoint2D, WorldPoint2D, WorldPoint2D];

export interface ZoneSliceSpec {
  zone_code: ZoneId;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

const WORLD_SPAN = 7.6;
const MIN_SURFACE_Y = 0.28;
const MAX_SURFACE_Y = 1.65;

/**
 * Fungsi transformasi baku koordinat geografis [lat, lon] -> Three.js Y-up (x, z)
 * mempertahankan bentuk riil poligon 4 titik yang digambar pengguna di Stage 1.
 */
export function geoQuadToWorldQuad(polygon: QuadPolygon): WorldQuad {
  const centroidLat = polygon.reduce((s, p) => s + p[0], 0) / 4;
  const centroidLon = polygon.reduce((s, p) => s + p[1], 0) / 4;
  const cosLat = Math.max(0.2, Math.cos((centroidLat * Math.PI) / 180));

  const raw = polygon.map(([lat, lon]) => ({
    x: (lon - centroidLon) * cosLat,
    // Utara (lat lebih besar) mengarah ke -z pada sumbu Three.js Y-up
    z: -(lat - centroidLat),
  }));

  const xs = raw.map((p) => p.x);
  const zs = raw.map((p) => p.z);
  const spanX = Math.max(1e-6, Math.max(...xs) - Math.min(...xs));
  const spanZ = Math.max(1e-6, Math.max(...zs) - Math.min(...zs));
  const scale = WORLD_SPAN / Math.max(spanX, spanZ);

  const normalized = raw.map((p) => ({
    x: p.x * scale,
    z: p.z * scale,
  }));

  return [normalized[0], normalized[1], normalized[2], normalized[3]];
}

export function bilinearWorldXZ(
  quad: WorldQuad,
  u: number,
  v: number
): WorldPoint2D {
  const [tl, tr, br, bl] = quad;
  const topX = tl.x + (tr.x - tl.x) * u;
  const topZ = tl.z + (tr.z - tl.z) * u;
  const botX = bl.x + (br.x - bl.x) * u;
  const botZ = bl.z + (br.z - bl.z) * u;

  return {
    x: topX + (botX - topX) * v,
    z: topZ + (botZ - topZ) * v,
  };
}

/**
 * Sampel tinggi permukaan Y-up pada koordinat (u, v) ∈ [0, 1]²
 * dari grid elevasi lahan + relief mikro faset low-poly.
 */
export function sampleSurfaceHeight(
  elevationGrid: ElevationGridData,
  u: number,
  v: number
): number {
  const rows = Math.max(2, elevationGrid.rows);
  const cols = Math.max(2, elevationGrid.cols);

  const gx = Math.min(cols - 1, Math.max(0, u * (cols - 1)));
  const gz = Math.min(rows - 1, Math.max(0, v * (rows - 1)));

  const c0 = Math.floor(gx);
  const c1 = Math.min(cols - 1, c0 + 1);
  const r0 = Math.floor(gz);
  const r1 = Math.min(rows - 1, r0 + 1);

  const tx = gx - c0;
  const tz = gz - r0;

  const g = elevationGrid.grid;
  const h00 = g[r0]?.[c0] ?? elevationGrid.avg_m;
  const h10 = g[r0]?.[c1] ?? elevationGrid.avg_m;
  const h01 = g[r1]?.[c0] ?? elevationGrid.avg_m;
  const h11 = g[r1]?.[c1] ?? elevationGrid.avg_m;

  const top = h00 + (h10 - h00) * tx;
  const bot = h01 + (h11 - h01) * tx;
  const elevM = top + (bot - top) * tz;

  const span = Math.max(8, elevationGrid.max_m - elevationGrid.min_m);
  const norm = Math.min(1, Math.max(0, (elevM - elevationGrid.min_m) / span));

  // Relief mikro halus agar bidang datar tetap memiliki faset low-poly yang hidup
  const microFacet =
    Math.sin(u * Math.PI * 3.0 + v * 1.8) * 0.045 +
    Math.cos(v * Math.PI * 2.5 - u * 1.4) * 0.035;

  return MIN_SURFACE_Y + norm * (MAX_SURFACE_Y - MIN_SURFACE_Y) + microFacet;
}

export function getZoneSlicesForLayout(layout: GridLayout): ZoneSliceSpec[] {
  switch (layout) {
    case '1x1':
      return [{ zone_code: 'Z-A', u0: 0, u1: 1, v0: 0, v1: 1 }];
    case '1x2':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 0.5, v0: 0, v1: 1 },
        { zone_code: 'Z-B', u0: 0.5, u1: 1, v0: 0, v1: 1 },
      ];
    case '2x1':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 1, v0: 0, v1: 0.5 },
        { zone_code: 'Z-B', u0: 0, u1: 1, v0: 0.5, v1: 1 },
      ];
    case '1x3':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 1 / 3, v0: 0, v1: 1 },
        { zone_code: 'Z-B', u0: 1 / 3, u1: 2 / 3, v0: 0, v1: 1 },
        { zone_code: 'Z-C', u0: 2 / 3, u1: 1, v0: 0, v1: 1 },
      ];
    case '3x1':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 1, v0: 0, v1: 1 / 3 },
        { zone_code: 'Z-B', u0: 0, u1: 1, v0: 1 / 3, v1: 2 / 3 },
        { zone_code: 'Z-C', u0: 0, u1: 1, v0: 2 / 3, v1: 1 },
      ];
    case '1l2r':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 0.5, v0: 0, v1: 1 },
        { zone_code: 'Z-B', u0: 0.5, u1: 1, v0: 0, v1: 0.5 },
        { zone_code: 'Z-C', u0: 0.5, u1: 1, v0: 0.5, v1: 1 },
      ];
    case '1x4':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 0.25, v0: 0, v1: 1 },
        { zone_code: 'Z-B', u0: 0.25, u1: 0.5, v0: 0, v1: 1 },
        { zone_code: 'Z-C', u0: 0.5, u1: 0.75, v0: 0, v1: 1 },
        { zone_code: 'Z-D', u0: 0.75, u1: 1, v0: 0, v1: 1 },
      ];
    case '4x1':
      return [
        { zone_code: 'Z-A', u0: 0, u1: 1, v0: 0, v1: 0.25 },
        { zone_code: 'Z-B', u0: 0, u1: 1, v0: 0.25, v1: 0.5 },
        { zone_code: 'Z-C', u0: 0, u1: 1, v0: 0.5, v1: 0.75 },
        { zone_code: 'Z-D', u0: 0, u1: 1, v0: 0.75, v1: 1 },
      ];
    case '2x2':
    default:
      return [
        { zone_code: 'Z-A', u0: 0, u1: 0.5, v0: 0, v1: 0.5 },
        { zone_code: 'Z-C', u0: 0.5, u1: 1, v0: 0, v1: 0.5 },
        { zone_code: 'Z-B', u0: 0, u1: 0.5, v0: 0.5, v1: 1 },
        { zone_code: 'Z-D', u0: 0.5, u1: 1, v0: 0.5, v1: 1 },
      ];
  }
}

/**
 * Bangun permukaan segitiga flat-shaded (non-indexed) untuk satu zona.
 */
export function buildZoneTopGeometry(
  worldQuad: WorldQuad,
  elevationGrid: ElevationGridData,
  slice: ZoneSliceSpec,
  segU = 10,
  segV = 10
): THREE.BufferGeometry {
  const positions: number[] = [];

  const getVert = (iu: number, iv: number): [number, number, number] => {
    const u = slice.u0 + (slice.u1 - slice.u0) * (iu / segU);
    const v = slice.v0 + (slice.v1 - slice.v0) * (iv / segV);
    const { x, z } = bilinearWorldXZ(worldQuad, u, v);
    const y = sampleSurfaceHeight(elevationGrid, u, v);
    return [x, y, z];
  };

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const p00 = getVert(iu, iv);
      const p10 = getVert(iu + 1, iv);
      const p11 = getVert(iu + 1, iv + 1);
      const p01 = getVert(iu, iv + 1);

      // Winding CCW menghadap +Y (atas)
      positions.push(...p00, ...p01, ...p10);
      positions.push(...p10, ...p01, ...p11);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geom.computeVertexNormals();
  return geom;
}

/**
 * Bangun garis batas luar kontur suatu zona sedikit di atas permukaan agar jelas saat disorot.
 */
export function buildZoneOutlinePoints(
  worldQuad: WorldQuad,
  elevationGrid: ElevationGridData,
  slice: ZoneSliceSpec,
  stepsPerEdge = 12,
  liftY = 0.035
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const pushSample = (u: number, v: number) => {
    const { x, z } = bilinearWorldXZ(worldQuad, u, v);
    const y = sampleSurfaceHeight(elevationGrid, u, v) + liftY;
    pts.push(new THREE.Vector3(x, y, z));
  };

  for (let i = 0; i <= stepsPerEdge; i++) {
    pushSample(slice.u0 + ((slice.u1 - slice.u0) * i) / stepsPerEdge, slice.v0);
  }
  for (let i = 1; i <= stepsPerEdge; i++) {
    pushSample(slice.u1, slice.v0 + ((slice.v1 - slice.v0) * i) / stepsPerEdge);
  }
  for (let i = 1; i <= stepsPerEdge; i++) {
    pushSample(slice.u1 - ((slice.u1 - slice.u0) * i) / stepsPerEdge, slice.v1);
  }
  for (let i = 1; i <= stepsPerEdge; i++) {
    pushSample(slice.u0, slice.v1 - ((slice.v1 - slice.v0) * i) / stepsPerEdge);
  }

  return pts;
}

export interface SoilStratumWallResult {
  layerIndex: number;
  geometry: THREE.BufferGeometry;
}

const STRATA_FRACTIONS: Array<[number, number]> = [
  [0.0, 0.22], // Topsoil
  [0.22, 0.5], // Subsoil Atas
  [0.5, 0.78], // Subsoil Dalam
  [0.78, 1.0], // Batuan Induk Lapuk
];

/**
 * Bangun 4 pita dinding samping (Side Wall) bervolume mengikuti kontur tepi poligon
 * dari permukaan y_top turun hingga y = -depth.
 */
export function buildSoilStrataWallGeometries(
  worldQuad: WorldQuad,
  elevationGrid: ElevationGridData,
  depth: number,
  edgeSteps = 20
): SoilStratumWallResult[] {
  // 4 sisi berurutan searah jarum jam agar normal dinding mengarah keluar
  const edges: Array<(t: number) => [number, number]> = [
    (t) => [t, 0], // Utara (TL -> TR)
    (t) => [1, t], // Timur (TR -> BR)
    (t) => [1 - t, 1], // Selatan (BR -> BL)
    (t) => [0, 1 - t], // Barat (BL -> TL)
  ];

  return STRATA_FRACTIONS.map(([fTop, fBot], layerIndex) => {
    const positions: number[] = [];

    for (const edgeFn of edges) {
      for (let i = 0; i < edgeSteps; i++) {
        const t0 = i / edgeSteps;
        const t1 = (i + 1) / edgeSteps;

        const [u0, v0] = edgeFn(t0);
        const [u1, v1] = edgeFn(t1);

        const p0 = bilinearWorldXZ(worldQuad, u0, v0);
        const p1 = bilinearWorldXZ(worldQuad, u1, v1);

        const surf0 = sampleSurfaceHeight(elevationGrid, u0, v0);
        const surf1 = sampleSurfaceHeight(elevationGrid, u1, v1);

        const totalDrop0 = surf0 + depth;
        const totalDrop1 = surf1 + depth;

        // Tambahkan riak tipis pada batas antar-strata agar tampak organik seperti tanah asli
        const wave0 =
          fTop > 0 && fTop < 1
            ? Math.sin(t0 * Math.PI * 3 + layerIndex * 1.7) * 0.03
            : 0;
        const wave1 =
          fTop > 0 && fTop < 1
            ? Math.sin(t1 * Math.PI * 3 + layerIndex * 1.7) * 0.03
            : 0;
        const waveBot0 =
          fBot > 0 && fBot < 1
            ? Math.sin(t0 * Math.PI * 3 + (layerIndex + 1) * 1.7) * 0.03
            : 0;
        const waveBot1 =
          fBot > 0 && fBot < 1
            ? Math.sin(t1 * Math.PI * 3 + (layerIndex + 1) * 1.7) * 0.03
            : 0;

        const yTop0 = surf0 - totalDrop0 * fTop + wave0;
        const yBot0 = surf0 - totalDrop0 * fBot + waveBot0;
        const yTop1 = surf1 - totalDrop1 * fTop + wave1;
        const yBot1 = surf1 - totalDrop1 * fBot + waveBot1;

        const a: [number, number, number] = [p0.x, yTop0, p0.z];
        const b: [number, number, number] = [p1.x, yTop1, p1.z];
        const c: [number, number, number] = [p1.x, yBot1, p1.z];
        const d: [number, number, number] = [p0.x, yBot0, p0.z];

        // Winding keluar untuk setiap sisi poligon
        positions.push(...a, ...b, ...c);
        positions.push(...a, ...c, ...d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geom.computeVertexNormals();

    return { layerIndex, geometry: geom };
  });
}

/**
 * Tutup bawah datar (Bottom Cap) pada y = -depth agar blok 3D tidak bolong saat diputar.
 */
export function buildBottomCapGeometry(
  worldQuad: WorldQuad,
  depth: number
): THREE.BufferGeometry {
  const [tl, tr, br, bl] = worldQuad;
  const y = -depth;

  const positions = [
    tl.x, y, tl.z,
    tr.x, y, tr.z,
    br.x, y, br.z,
    tl.x, y, tl.z,
    br.x, y, br.z,
    bl.x, y, bl.z,
  ];

  const geom = new THREE.BufferGeometry();
  geom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geom.computeVertexNormals();
  return geom;
}

export interface CropInstanceTransform {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  scale: number;
}

function deterministicHash(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generate titik sebaran tanaman di permukaan zona untuk `THREE.InstancedMesh`.
 */
export function generateZoneCropInstances(
  worldQuad: WorldQuad,
  elevationGrid: ElevationGridData,
  slice: ZoneSliceSpec,
  zoneIndex: number,
  gridCols = 6,
  gridRows = 6
): CropInstanceTransform[] {
  const transforms: CropInstanceTransform[] = [];
  const marginU = (slice.u1 - slice.u0) * 0.12;
  const marginV = (slice.v1 - slice.v0) * 0.12;

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const idx = zoneIndex * 100 + r * gridCols + c;
      const jitterU = (deterministicHash(idx + 1) - 0.5) * 0.035;
      const jitterV = (deterministicHash(idx + 2) - 0.5) * 0.035;

      const fu = gridCols === 1 ? 0.5 : c / (gridCols - 1);
      const fv = gridRows === 1 ? 0.5 : r / (gridRows - 1);

      const u = Math.min(
        slice.u1 - marginU * 0.5,
        Math.max(
          slice.u0 + marginU * 0.5,
          slice.u0 + marginU + fu * (slice.u1 - slice.u0 - marginU * 2) + jitterU
        )
      );
      const v = Math.min(
        slice.v1 - marginV * 0.5,
        Math.max(
          slice.v0 + marginV * 0.5,
          slice.v0 + marginV + fv * (slice.v1 - slice.v0 - marginV * 2) + jitterV
        )
      );

      const { x, z } = bilinearWorldXZ(worldQuad, u, v);
      const y = sampleSurfaceHeight(elevationGrid, u, v);

      transforms.push({
        x,
        y,
        z,
        rotationY: deterministicHash(idx + 3) * Math.PI * 2,
        scale: 0.85 + deterministicHash(idx + 4) * 0.35,
      });
    }
  }

  return transforms;
}

export function getZoneAnchorWorldPosition(
  worldQuad: WorldQuad,
  elevationGrid: ElevationGridData,
  slice: ZoneSliceSpec
): [number, number, number] {
  const u = (slice.u0 + slice.u1) / 2;
  const v = (slice.v0 + slice.v1) / 2;
  const { x, z } = bilinearWorldXZ(worldQuad, u, v);
  const y = sampleSurfaceHeight(elevationGrid, u, v);
  return [x, y + 0.55, z];
}

export function fallbackQuad(): QuadPolygon {
  const pts: LatLngPoint[] = [
    [-6.723, 107.0235],
    [-6.723, 107.0255],
    [-6.7246, 107.0255],
    [-6.7246, 107.0235],
  ];
  return [pts[0], pts[1], pts[2], pts[3]];
}
