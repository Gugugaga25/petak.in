'use client';

import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Polygon,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Crosshair,
  LocateFixed,
  Map as MapIcon,
  Minus,
  Plus,
  RotateCcw,
  Satellite,
} from 'lucide-react';
import {
  ZONE_PALETTE,
  type LatLngPoint,
  type QuadPolygon,
  type ZoneId,
  type ZonePhysicalProfile,
} from '@/types/scene';
import { createDefaultQuadAround, isConvexQuad } from '@/lib/geo/polygon';

type BasemapMode = 'satellite' | 'street';

interface FarmPolygonMapProps {
  polygon: QuadPolygon;
  zones: ZonePhysicalProfile[];
  selectedZoneId: ZoneId;
  flyTrigger: number;
  onPolygonDrag: (next: QuadPolygon) => void;
  onPolygonCommit: (next: QuadPolygon) => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onResetPolygon: () => void;
}

const CORNER_LABELS = [
  'Titik 1 — Kiri Atas',
  'Titik 2 — Kanan Atas',
  'Titik 3 — Kanan Bawah',
  'Titik 4 — Kiri Bawah',
];

function createVertexIcon(index: number) {
  return L.divIcon({
    className: 'petak-vertex-handle',
    html: `<div title="${CORNER_LABELS[index]}" style="width:20px;height:20px;border-radius:9999px;background:#2D5512;border:2px solid #FFFFFF;color:#FFFFFF;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.42);cursor:grab;">${index + 1}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createZoneLabelIcon(zone: ZonePhysicalProfile, isSelected: boolean) {
  const palette = ZONE_PALETTE[zone.zone_code];
  const areaText = zone.area_hectares.toFixed(2).replace('.', ',');
  const bg = isSelected ? '#27460D' : 'rgba(250, 251, 245, 0.94)';
  const titleColor = isSelected ? '#FAFBF5' : '#1F241D';
  const subColor = isSelected ? '#DCE9C0' : '#4E5B46';
  const borderColor = isSelected ? '#E19F15' : '#C5D5B8';

  return L.divIcon({
    className: 'petak-zone-badge',
    html: `<div style="display:inline-flex;flex-direction:column;align-items:center;padding:4px 8px;border-radius:10px;background:${bg};border:1.5px solid ${borderColor};box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;backdrop-filter:blur(4px);cursor:pointer;">
      <div style="display:flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:${titleColor};line-height:1.15;">
        <span style="width:6px;height:6px;border-radius:9999px;background:${palette.dot};display:inline-block;"></span>
        <span>${zone.zone_code} · ${areaText} ha</span>
      </div>
      <div style="font-size:9.5px;font-variant-numeric:tabular-nums;color:${subColor};margin-top:1.5px;line-height:1.1;">
        ${zone.elevation_avg} mdpl · ${zone.slope_deg.toFixed(0)}°
      </div>
    </div>`,
    iconSize: [96, 36],
    iconAnchor: [48, 18],
  });
}

/**
 * Mengelola basemap langsung via Leaflet API agar aman terhadap React 19 StrictMode/HMR
 * dengan citra satelit resolusi tinggi hingga zoom 20 agar pemetaan 4 titik tetap tajam.
 */
function BasemapController({ mode }: { mode: BasemapMode }) {
  const map = useMap();

  useEffect(() => {
    const layers: L.TileLayer[] = [];

    if (mode === 'satellite') {
      const satelliteLayer = L.tileLayer(
        'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        {
          subdomains: ['0', '1', '2', '3'],
          attribution: 'Citra Satelit &copy; Google',
          maxNativeZoom: 20,
          maxZoom: 20,
        }
      );
      satelliteLayer.addTo(map);
      layers.push(satelliteLayer);
    } else {
      const osmLayer = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors',
          maxNativeZoom: 19,
          maxZoom: 20,
        }
      );
      osmLayer.addTo(map);
      layers.push(osmLayer);
    }

    return () => {
      for (const layer of layers) {
        if (map.hasLayer(layer)) {
          map.removeLayer(layer);
        }
      }
    };
  }, [map, mode]);

  return null;
}

function MapViewportSync({
  polygon,
  flyTrigger,
}: {
  polygon: QuadPolygon;
  flyTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    const bounds = L.latLngBounds(polygon);
    map.flyToBounds(bounds, {
      padding: [48, 48],
      maxZoom: 18,
      duration: 0.75,
    });
  }, [flyTrigger, map]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function CustomMapControls({
  polygon,
  onResetPolygon,
  onMoveToCenter,
}: {
  polygon: QuadPolygon;
  onResetPolygon: () => void;
  onMoveToCenter: (lat: number, lon: number) => void;
}) {
  const map = useMap();

  const handleFit = () => {
    const bounds = L.latLngBounds(polygon);
    map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 18, duration: 0.55 });
  };

  const handlePlaceHere = () => {
    const center = map.getCenter();
    onMoveToCenter(center.lat, center.lng);
  };

  return (
    <>
      {/* Kontrol Kanan Atas */}
      <div className="absolute right-3 top-3 z-[450] flex flex-col gap-1.5">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5]/95 shadow-md backdrop-blur-sm">
          <button
            type="button"
            onClick={() => map.zoomIn()}
            title="Perbesar peta"
            aria-label="Perbesar peta"
            className="flex h-8 w-8 items-center justify-center text-[#1F241D] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px bg-[#DCE2D7]" />
          <button
            type="button"
            onClick={() => map.zoomOut()}
            title="Perkecil peta"
            aria-label="Perkecil peta"
            className="flex h-8 w-8 items-center justify-center text-[#1F241D] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px bg-[#DCE2D7]" />
          <button
            type="button"
            onClick={handleFit}
            title="Fokus ke poligon lahan"
            aria-label="Fokus ke poligon lahan"
            className="flex h-8 w-8 items-center justify-center text-[#325711] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
          >
            <LocateFixed className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onResetPolygon}
          title="Reset bentuk poligon 4 titik"
          aria-label="Reset bentuk poligon 4 titik"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/95 text-[#4E5B46] shadow-md backdrop-blur-sm transition-colors hover:bg-[#EAEFE4] hover:text-[#1F241D] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tombol Taruh Poligon di Tengah Layar */}
      <div className="absolute bottom-3 right-3 z-[450]">
        <button
          type="button"
          onClick={handlePlaceHere}
          title="Pindahkan poligon ke titik tengah tampilan peta saat ini"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/95 px-3 py-1.5 text-[11px] font-semibold text-[#2E3629] shadow-md backdrop-blur-sm transition-all hover:bg-[#325711] hover:text-white active:scale-[0.98] cursor-pointer"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span>Pindah ke Tengah Peta</span>
        </button>
      </div>
    </>
  );
}

export default function FarmPolygonMap({
  polygon,
  zones,
  selectedZoneId,
  flyTrigger,
  onPolygonDrag,
  onPolygonCommit,
  onSelectZone,
  onResetPolygon,
}: FarmPolygonMapProps) {
  const [basemap, setBasemap] = useState<BasemapMode>('satellite');
  const [mapInstanceKey] = useState(() => `petak-map-${Math.random().toString(36).slice(2, 9)}`);

  const initialCenter = useMemo<LatLngPoint>(() => {
    const lat = polygon.reduce((s, p) => s + p[0], 0) / 4;
    const lon = polygon.reduce((s, p) => s + p[1], 0) / 4;
    return [lat, lon];
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const vertexIcons = useMemo(
    () => [0, 1, 2, 3].map((idx) => createVertexIcon(idx)),
    []
  );

  const updateCorner = (
    cornerIndex: number,
    lat: number,
    lng: number,
    commit: boolean,
    marker?: L.Marker
  ) => {
    const next: QuadPolygon = [
      polygon[0],
      polygon[1],
      polygon[2],
      polygon[3],
    ];
    next[cornerIndex] = [
      Math.round(lat * 1_000_000) / 1_000_000,
      Math.round(lng * 1_000_000) / 1_000_000,
    ];

    if (!isConvexQuad(next)) {
      if (commit && marker) {
        marker.setLatLng(polygon[cornerIndex]);
      }
      return;
    }

    onPolygonDrag(next);
    if (commit) {
      onPolygonCommit(next);
    }
  };

  const handleMoveToCenter = (lat: number, lon: number) => {
    const nextQuad = createDefaultQuadAround(lat, lon, 108, 84);
    onPolygonDrag(nextQuad);
    onPolygonCommit(nextQuad);
  };

  const isSatellite = basemap === 'satellite';

  return (
    <div
      data-lenis-prevent
      className="relative isolate z-0 h-full w-full overflow-hidden rounded-2xl border border-[#C8D6BC] bg-[#E7F0DF]"
    >
      <MapContainer
        key={mapInstanceKey}
        center={initialCenter}
        zoom={17}
        minZoom={5}
        maxZoom={20}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full z-0"
      >
        <BasemapController mode={basemap} />
        <MapViewportSync polygon={polygon} flyTrigger={flyTrigger} />
        <CustomMapControls
          polygon={polygon}
          onResetPolygon={onResetPolygon}
          onMoveToCenter={handleMoveToCenter}
        />

        {/* Sub-zona hasil preset 1x1 / 1x2 / 1x3 / 2x2 */}
        {zones.map((zone) => {
          const palette = ZONE_PALETTE[zone.zone_code];
          const isSelected = zone.zone_code === selectedZoneId;
          return (
            <Polygon
              key={zone.zone_code}
              positions={zone.polygon}
              pathOptions={{
                color: isSelected
                  ? '#E19F15'
                  : isSatellite
                    ? '#FAFBF5'
                    : '#325711',
                weight: isSelected ? 2.6 : 1.5,
                fillColor: palette.fill,
                fillOpacity: isSelected ? 0.38 : 0.24,
                dashArray: isSelected ? undefined : '5 4',
              }}
              eventHandlers={{
                click: () => onSelectZone(zone.zone_code),
              }}
            />
          );
        })}

        {/* Batas luar poligon 4 titik */}
        <Polygon
          positions={polygon}
          interactive={false}
          pathOptions={{
            color: isSatellite ? '#FAFBF5' : '#27460D',
            weight: 3,
            fillOpacity: 0,
          }}
        />

        {/* Label mengambang tiap zona */}
        {zones.map((zone) => (
          <Marker
            key={`label-${zone.zone_code}`}
            position={zone.centroid}
            icon={createZoneLabelIcon(zone, zone.zone_code === selectedZoneId)}
            eventHandlers={{
              click: () => onSelectZone(zone.zone_code),
            }}
          />
        ))}

        {/* 4 titik sudut poligon yang bisa digeser */}
        {polygon.map((point, idx) => (
          <Marker
            key={`vertex-${idx}`}
            position={point}
            draggable
            icon={vertexIcons[idx]}
            zIndexOffset={600}
            eventHandlers={{
              drag: (e) => {
                const marker = e.target as L.Marker;
                const { lat, lng } = marker.getLatLng();
                updateCorner(idx, lat, lng, false, marker);
              },
              dragend: (e) => {
                const marker = e.target as L.Marker;
                const { lat, lng } = marker.getLatLng();
                updateCorner(idx, lat, lng, true, marker);
              },
            }}
          />
        ))}
      </MapContainer>

      {/* Switcher Layer Peta (Satelit untuk Lahan | Peta Jalan OSM) */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[450]">
        <div className="inline-flex items-center rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/95 p-0.5 shadow-md backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setBasemap('satellite')}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              isSatellite
                ? 'bg-[#325711] text-white'
                : 'text-[#4E5B46] hover:text-[#1F241D]'
            }`}
          >
            <Satellite className="h-3 w-3" />
            <span>Satelit</span>
          </button>
          <button
            type="button"
            onClick={() => setBasemap('street')}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              !isSatellite
                ? 'bg-[#325711] text-white'
                : 'text-[#4E5B46] hover:text-[#1F241D]'
            }`}
          >
            <MapIcon className="h-3 w-3" />
            <span>Peta Jalan</span>
          </button>
        </div>
      </div>

      {/* Petunjuk Geser Titik Sudut */}
      <div className="pointer-events-none absolute left-1/2 top-3 z-[440] hidden -translate-x-1/2 sm:block">
        <div className="rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/92 px-3.5 py-1 text-[11px] font-medium text-[#2E3629] shadow-sm backdrop-blur-sm whitespace-nowrap">
          Geser 4 titik sudut untuk sesuaikan batas petak
        </div>
      </div>

      {/* Legend Zona di Kiri Bawah */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[440] max-w-[60%]">
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/95 px-2 py-1 shadow-md backdrop-blur-sm">
          {zones.map((zone) => {
            const palette = ZONE_PALETTE[zone.zone_code];
            const isSelected = zone.zone_code === selectedZoneId;
            return (
              <button
                key={`legend-${zone.zone_code}`}
                type="button"
                onClick={() => onSelectZone(zone.zone_code)}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#325711] text-white'
                    : 'text-[#2E3629] hover:bg-[#EAEFE4]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: palette.dot }}
                />
                <span>{zone.zone_code}</span>
                <span className="font-mono text-[10px] opacity-85 tabular-nums">
                  {zone.area_hectares.toFixed(1).replace('.', ',')}ha
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
