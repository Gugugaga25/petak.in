'use client';

import React, { useMemo } from 'react';
import {
  type FarmRecord,
  type SceneState,
  type ZoneId,
} from '@/types/scene';
import {
  bilinearWorldXZ,
  geoQuadToWorldQuad,
  getZoneSlicesForLayout,
  sampleSurfaceHeight,
} from '@/lib/geo/terrain3d';

interface FarmMiniDioramaPreviewProps {
  farm: FarmRecord;
  scene?: SceneState | null;
  snapshotUrl?: string | null;
}

const NEUTRAL_ZONE_COLORS: Record<ZoneId, string> = {
  'Z-A': '#D2D368',
  'Z-B': '#75B041',
  'Z-C': '#D8C34C',
  'Z-D': '#8DC04E',
};

function getSuitabilityTopColor(score: number | null | undefined, risk: number | null | undefined, zoneId: ZoneId): string {
  if (typeof risk === 'number' && risk >= 70) return '#DC4A3D';
  if (typeof score !== 'number') return NEUTRAL_ZONE_COLORS[zoneId];
  if (score >= 85) return '#3D8A2C';
  if (score >= 70) return '#7BB634';
  if (score >= 55) return '#DFBE34';
  return '#E4842E';
}

/**
 * Proyeksi isometrik ringan dari koordinat 3D Three.js Y-up (x, y, z) ke layar SVG 2D.
 * Sudut kamera seragam dengan sudut default TerrainDiorama3D (sekitar 45° azimuth).
 */
function projectIso(x: number, y: number, z: number): [number, number] {
  const cosA = Math.SQRT1_2;
  const rx = (x - z) * cosA;
  const rz = (x + z) * cosA;
  const sx = 200 + rx * 28.5;
  const sy = 122 + rz * 15.2 - y * 30.5;
  return [sx, sy];
}

function ptsToAttr(pts: Array<[number, number]>): string {
  return pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
}

/**
 * Pratinjau 3D bervolume ringan untuk setiap kartu lahan tersimpan:
 * - Jika pengguna sudah membuka/menganalisis lahan di Stage 2, menampilkan
 *   cuplikan WebGL 3D asli (`snapshotUrl`) yang tersimpan di store.
 * - Jika belum, merender diorama isometrik 3D dari poligon riil, grid elevasi,
 *   template zona (mendukung seluruh 9 layout), dan 4 lapisan tanah lahan tersebut.
 */
export default function FarmMiniDioramaPreview({
  farm,
  scene,
  snapshotUrl,
}: FarmMiniDioramaPreviewProps) {
  const dioramaGeometry = useMemo(() => {
    const quad = geoQuadToWorldQuad(farm.boundary_polygon);
    const slices = getZoneSlicesForLayout(farm.grid_layout);
    const soilDepth = 1.05;
    const strataFallback = ['#5D3F22', '#825B34', '#9E7447', '#C09F72'];
    const strataColors = [0, 1, 2, 3].map(
      (idx) => farm.soil_profile.strata_profile[idx]?.color_hex ?? strataFallback[idx]
    );

    const samplePoint = (u: number, v: number, yOverride?: number) => {
      const xz = bilinearWorldXZ(quad, u, v);
      const y =
        yOverride !== undefined
          ? yOverride
          : sampleSurfaceHeight(farm.elevation_grid, u, v);
      return projectIso(xz.x, y, xz.z);
    };

    // 2 sisi dinding depan yang menghadap kamera (tepi kanan u=1 & tepi bawah v=1)
    const buildFrontWallBands = (
      edge: 'right' | 'bottom',
      shadeOpacity: number
    ) => {
      const steps = 6;
      const bands: Array<{ points: string; color: string; opacity: number }> =
        [];

      for (let layer = 0; layer < 4; layer++) {
        const fTop = layer / 4;
        const fBot = (layer + 1) / 4;
        const topPts: Array<[number, number]> = [];
        const botPts: Array<[number, number]> = [];

        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const u = edge === 'right' ? 1 : t;
          const v = edge === 'right' ? t : 1;
          const surfY = sampleSurfaceHeight(farm.elevation_grid, u, v);
          const yTop = surfY - (surfY + soilDepth) * fTop;
          const yBot = surfY - (surfY + soilDepth) * fBot;
          topPts.push(samplePoint(u, v, yTop));
          botPts.push(samplePoint(u, v, yBot));
        }

        const poly = [...topPts, ...botPts.reverse()];
        bands.push({
          points: ptsToAttr(poly),
          color: strataColors[layer],
          opacity: shadeOpacity,
        });
      }
      return bands;
    };

    const rightWall = buildFrontWallBands('right', 0.92);
    const bottomWall = buildFrontWallBands('bottom', 1);

    // Permukaan tiap zona sesuai template aktif (1x1, 1x2, 2x1, 1x3, 3x1, 1l2r, 2x2, 1x4, 4x1)
    const zonePolys = slices.map((slice) => {
      const zoneAI = scene?.zones.find((z) => z.zone_id === slice.zone_code);
      const p00 = samplePoint(slice.u0, slice.v0);
      const p10 = samplePoint(slice.u1, slice.v0);
      const p11 = samplePoint(slice.u1, slice.v1);
      const p01 = samplePoint(slice.u0, slice.v1);

      const uMid = (slice.u0 + slice.u1) / 2;
      const vMid = (slice.v0 + slice.v1) / 2;
      const center = samplePoint(uMid, vMid);

      return {
        zoneCode: slice.zone_code,
        points: ptsToAttr([p00, p10, p11, p01]),
        fill: getSuitabilityTopColor(
          zoneAI?.suitability_score,
          zoneAI?.risk_score,
          slice.zone_code
        ),
        cx: center[0],
        cy: center[1],
      };
    });

    // Bayangan lembut di bawah blok
    const shadowPts = [
      samplePoint(0, 0, -soilDepth - 0.14),
      samplePoint(1, 0, -soilDepth - 0.14),
      samplePoint(1, 1, -soilDepth - 0.14),
      samplePoint(0, 1, -soilDepth - 0.14),
    ];

    return {
      rightWall,
      bottomWall,
      zonePolys,
      shadowPoints: ptsToAttr(shadowPts),
    };
  }, [farm, scene]);

  if (snapshotUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#DCE8CA]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={snapshotUrl}
          alt={`Cuplikan 3D ${farm.name}`}
          className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#1D2C11]/35 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #CFE0EC 0%, #DFEAD6 42%, #E4EFD4 70%, #D8E6C3 100%)',
      }}
    >
      {/* Siluet Pegunungan Halus (Senada TerrainDiorama3D) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 h-[52%] w-full opacity-55"
      >
        <path
          d="M0 95 Q60 68 125 84 T245 62 T340 76 T400 58 L400 120 L0 120 Z"
          fill="#9EB8BE"
          opacity="0.35"
        />
        <path
          d="M0 105 Q75 82 155 95 T300 84 T400 90 L400 120 L0 120 Z"
          fill="#B6CAA6"
          opacity="0.5"
        />
      </svg>

      {/* Diorama Isometrik 3D Bervolume */}
      <svg
        viewBox="0 0 400 220"
        className="relative z-10 h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        aria-label={`Pratinjau 3D ${farm.name}`}
      >
        {/* Grid alas isometrik tipis */}
        <g stroke="#9BB485" strokeWidth="0.6" opacity="0.32">
          {[-4, -2, 0, 2, 4].map((offset) => {
            const a = projectIso(-5.5, -1.15, offset * 1.3);
            const b = projectIso(5.5, -1.15, offset * 1.3);
            const c = projectIso(offset * 1.3, -1.15, -5.5);
            const d = projectIso(offset * 1.3, -1.15, 5.5);
            return (
              <React.Fragment key={offset}>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
                <line x1={c[0]} y1={c[1]} x2={d[0]} y2={d[1]} />
              </React.Fragment>
            );
          })}
        </g>

        {/* Bayangan lembut di bawah blok */}
        <polygon
          points={dioramaGeometry.shadowPoints}
          fill="#1D2C11"
          opacity="0.14"
        />

        {/* 4 Strata Dinding Samping Tanah */}
        <g>
          {dioramaGeometry.bottomWall.map((band, i) => (
            <polygon
              key={`bot-${i}`}
              points={band.points}
              fill={band.color}
              opacity={band.opacity}
            />
          ))}
          {dioramaGeometry.rightWall.map((band, i) => (
            <polygon
              key={`right-${i}`}
              points={band.points}
              fill={band.color}
              opacity={band.opacity}
            />
          ))}
        </g>

        {/* Permukaan Zona sesuai Template Aktif */}
        <g>
          {dioramaGeometry.zonePolys.map((poly) => (
            <g key={poly.zoneCode}>
              <polygon
                points={poly.points}
                fill={poly.fill}
                stroke="#FAFBF5"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              <rect
                x={poly.cx - 15}
                y={poly.cy - 8}
                width="30"
                height="15"
                rx="6"
                fill="#FFFFFF"
                fillOpacity="0.82"
              />
              <text
                x={poly.cx}
                y={poly.cy + 2.5}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#1D2C11"
              >
                {poly.zoneCode}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
