import type {
  GridLayout,
  LatLngPoint,
  QuadPolygon,
  ZoneId,
} from '@/types/scene';

const EARTH_RADIUS_M = 6371000;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Buat poligon 4 titik cembung (TL, TR, BR, BL) mengelilingi titik pusat.
 */
export function createDefaultQuadAround(
  lat: number,
  lon: number,
  halfWidthMeters = 105,
  halfHeightMeters = 82
): QuadPolygon {
  const latDelta = (halfHeightMeters / EARTH_RADIUS_M) * (180 / Math.PI);
  const cosLat = Math.max(0.15, Math.cos(lat * DEG_TO_RAD));
  const lonDelta =
    (halfWidthMeters / (EARTH_RADIUS_M * cosLat)) * (180 / Math.PI);

  const tl: LatLngPoint = [
    roundCoord(lat + latDelta * 0.96),
    roundCoord(lon - lonDelta * 0.92),
  ];
  const tr: LatLngPoint = [
    roundCoord(lat + latDelta * 1.04),
    roundCoord(lon + lonDelta * 1.02),
  ];
  const br: LatLngPoint = [
    roundCoord(lat - latDelta * 0.94),
    roundCoord(lon + lonDelta * 0.96),
  ];
  const bl: LatLngPoint = [
    roundCoord(lat - latDelta * 1.02),
    roundCoord(lon - lonDelta * 1.04),
  ];

  return [tl, tr, br, bl];
}

export function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function computeCentroid(points: LatLngPoint[]): LatLngPoint {
  const count = points.length || 1;
  const sumLat = points.reduce((acc, p) => acc + p[0], 0);
  const sumLon = points.reduce((acc, p) => acc + p[1], 0);
  return [roundCoord(sumLat / count), roundCoord(sumLon / count)];
}

/**
 * Hitung luas poligon dalam hektare menggunakan proyeksi lokal equirectangular
 * pada centroid (sangat akurat untuk skala petak lahan 0.1 - 500 Ha).
 */
export function computePolygonAreaHectares(points: LatLngPoint[]): number {
  if (points.length < 3) return 0;
  const [refLat, refLon] = computeCentroid(points);
  const cosRef = Math.cos(refLat * DEG_TO_RAD);

  const projected = points.map(([lat, lon]) => {
    const x = (lon - refLon) * DEG_TO_RAD * EARTH_RADIUS_M * cosRef;
    const y = (lat - refLat) * DEG_TO_RAD * EARTH_RADIUS_M;
    return [x, y] as const;
  });

  let twiceArea = 0;
  for (let i = 0; i < projected.length; i++) {
    const [x1, y1] = projected[i];
    const [x2, y2] = projected[(i + 1) % projected.length];
    twiceArea += x1 * y2 - x2 * y1;
  }

  const areaSqMeters = Math.abs(twiceArea) / 2;
  const hectares = areaSqMeters / 10000;
  return Math.max(0.05, Math.round(hectares * 100) / 100);
}

/**
 * Validasi apakah 4 titik membentuk segi empat cembung tanpa sisi saling silang.
 */
export function isConvexQuad(points: QuadPolygon): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = points[i];
    const b = points[(i + 1) % 4];
    const c = points[(i + 2) % 4];
    const cross =
      (b[1] - a[1]) * (c[0] - b[0]) - (b[0] - a[0]) * (c[1] - b[1]);
    if (Math.abs(cross) < 1e-12) return false;
    const currentSign = cross > 0 ? 1 : -1;
    if (sign === 0) {
      sign = currentSign;
    } else if (sign !== currentSign) {
      return false;
    }
  }
  return true;
}

/**
 * Interpolasi bilinear di dalam quad [TL, TR, BR, BL]
 * u: 0 (kiri) -> 1 (kanan), v: 0 (atas) -> 1 (bawah)
 */
export function bilinearPoint(
  quad: QuadPolygon,
  u: number,
  v: number
): LatLngPoint {
  const [tl, tr, br, bl] = quad;
  const topLat = tl[0] + (tr[0] - tl[0]) * u;
  const topLon = tl[1] + (tr[1] - tl[1]) * u;
  const botLat = bl[0] + (br[0] - bl[0]) * u;
  const botLon = bl[1] + (br[1] - bl[1]) * u;

  return [
    roundCoord(topLat + (botLat - topLat) * v),
    roundCoord(topLon + (botLon - topLon) * v),
  ];
}

export interface SubdividedZoneGeometry {
  zone_code: ZoneId;
  polygon: QuadPolygon;
  centroid: LatLngPoint;
  area_hectares: number;
  coordinates_normalized: [number, number][];
}

export function getZoneSlicesByLayout(layout: GridLayout): Array<{
  zone_code: ZoneId;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}> {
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
      // 1 besar di kiri (Z-A) + 2 bertumpuk di kanan (Z-B atas, Z-C bawah)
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
 * Membagi poligon 4 titik menjadi berbagai template bentuk zona secara presisi.
 */
export function subdivideQuadByLayout(
  quad: QuadPolygon,
  layout: GridLayout
): SubdividedZoneGeometry[] {
  const slices = getZoneSlicesByLayout(layout);

  return slices.map(({ zone_code, u0, u1, v0, v1 }) => {
    const polygon: QuadPolygon = [
      bilinearPoint(quad, u0, v0),
      bilinearPoint(quad, u1, v0),
      bilinearPoint(quad, u1, v1),
      bilinearPoint(quad, u0, v1),
    ];

    return {
      zone_code,
      polygon,
      centroid: computeCentroid(polygon),
      area_hectares: computePolygonAreaHectares(polygon),
      coordinates_normalized: [
        [Number(u0.toFixed(3)), Number(v0.toFixed(3))],
        [Number(u1.toFixed(3)), Number(v0.toFixed(3))],
        [Number(u1.toFixed(3)), Number(v1.toFixed(3))],
        [Number(u0.toFixed(3)), Number(v1.toFixed(3))],
      ],
    };
  });
}

/**
 * Ambil grid titik di dalam quad untuk permintaan Open-Meteo Elevation (GLO-90).
 */
export function sampleGridPoints(
  quad: QuadPolygon,
  rows = 5,
  cols = 5
): LatLngPoint[] {
  const points: LatLngPoint[] = [];
  for (let r = 0; r < rows; r++) {
    const v = rows === 1 ? 0.5 : r / (rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = cols === 1 ? 0.5 : c / (cols - 1);
      points.push(bilinearPoint(quad, u, v));
    }
  }
  return points;
}

export function formatCoordPair(lat: number, lon: number): string {
  const latDir = lat < 0 ? 'S' : 'N';
  const lonDir = lon < 0 ? 'W' : 'E';
  return `${lat.toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
}
