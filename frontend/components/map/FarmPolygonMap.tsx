'use client';

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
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

function createBasemapLayer(mode: BasemapMode): L.TileLayer {
  if (mode === 'satellite') {
    return L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      {
        subdomains: ['0', '1', '2', '3'],
        attribution: 'Citra Satelit &copy; Google',
        maxNativeZoom: 20,
        maxZoom: 20,
      }
    );
  }
  return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxNativeZoom: 19,
    maxZoom: 20,
  });
}

/**
 * Peta poligon 4 titik berbasis Leaflet native (tanpa react-leaflet MapContainer)
 * sehingga 100% kebal terhadap React 19 StrictMode, HMR, dan Next.js 16 Router Cache / <Activity>.
 */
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

    const mapHostRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const basemapLayerRef = useRef<L.TileLayer | null>(null);
    const overlayGroupRef = useRef<L.LayerGroup | null>(null);
    const vertexMarkersRef = useRef<L.Marker[]>([]);
    const draggingIdxRef = useRef<number | null>(null);

    // Refs terbaru untuk menghindari stale closure di event handler marker Leaflet
    const polygonRef = useRef<QuadPolygon>(polygon);
    const basemapRef = useRef<BasemapMode>(basemap);
    const onPolygonDragRef = useRef(onPolygonDrag);
    const onPolygonCommitRef = useRef(onPolygonCommit);
    const onSelectZoneRef = useRef(onSelectZone);

    useEffect(() => {
      polygonRef.current = polygon;
    }, [polygon]);

    useEffect(() => {
      basemapRef.current = basemap;
    }, [basemap]);

    useEffect(() => {
      onPolygonDragRef.current = onPolygonDrag;
      onPolygonCommitRef.current = onPolygonCommit;
      onSelectZoneRef.current = onSelectZone;
    }, [onPolygonDrag, onPolygonCommit, onSelectZone]);

          // 1. Inisialisasi & pembersihan total instance Leaflet pada elemen DOM terpisah
          useEffect(() => {
            const host = mapHostRef.current;
            if (!host) return;

            const mapEl = document.createElement('div');
            mapEl.style.width = '100%';
            mapEl.style.height = '100%';
            host.replaceChildren(mapEl);

            const initialPoly = polygonRef.current;
            const centerLat = initialPoly.reduce((s, p) => s + p[0], 0) / 4;
            const centerLon = initialPoly.reduce((s, p) => s + p[1], 0) / 4;

            const map = L.map(mapEl, {
              center: [centerLat, centerLon],
              zoom: 17,
              minZoom: 5,
              maxZoom: 20,
              zoomControl: false,
              scrollWheelZoom: true,
            });

            mapRef.current = map;

            const initialTile = createBasemapLayer(basemapRef.current).addTo(map);
            basemapLayerRef.current = initialTile;

            const overlayGroup = L.layerGroup().addTo(map);
            overlayGroupRef.current = overlayGroup;

            // 4 marker sudut poligon yang bisa digeser
            const markers: L.Marker[] = initialPoly.map((pos, idx) => {
              const marker = L.marker(pos, {
                draggable: true,
                icon: createVertexIcon(idx),
                zIndexOffset: 600,
              }).addTo(map);

              const applyCornerMove = (commit: boolean) => {
                const { lat, lng } = marker.getLatLng();
                const current = polygonRef.current;
                const next: QuadPolygon = [
                  current[0],
                  current[1],
                  current[2],
                  current[3],
                ];
                next[idx] = [
                  Math.round(lat * 1_000_000) / 1_000_000,
                  Math.round(lng * 1_000_000) / 1_000_000,
                ];

                if (!isConvexQuad(next)) {
                  if (commit) {
                    marker.setLatLng(current[idx]);
                  }
                  return;
                }

                polygonRef.current = next;
                onPolygonDragRef.current(next);
                if (commit) {
                  onPolygonCommitRef.current(next);
                }
              };

      marker.on('dragstart', () => {
            draggingIdxRef.current = idx;
          });
          marker.on('drag', () => {
            applyCornerMove(false);
          });
          marker.on('dragend', () => {
            draggingIdxRef.current = null;
            applyCornerMove(true);
          });

            return marker;
          });

          vertexMarkersRef.current = markers;

          // Pastikan ukuran peta selalu akurat setelah layout settle
          const resizeRaf = window.requestAnimationFrame(() => {
            map.invalidateSize();
            map.fitBounds(L.latLngBounds(initialPoly), {
              padding: [48, 48],
              maxZoom: 18,
            });
          });

          return () => {
            window.cancelAnimationFrame(resizeRaf);
            draggingIdxRef.current = null;
            vertexMarkersRef.current = [];
            overlayGroupRef.current = null;
            basemapLayerRef.current = null;
            mapRef.current = null;
            map.remove();
            mapEl.remove();
          };
        }, []);

        // 2. Ganti basemap Satelit <-> Peta Jalan
        useEffect(() => {
            const map = mapRef.current;
            if (!map) return;

            if (basemapLayerRef.current) {
              map.removeLayer(basemapLayerRef.current);
              basemapLayerRef.current = null;
            }

            const nextTile = createBasemapLayer(basemap).addTo(map);
            basemapLayerRef.current = nextTile;
          }, [basemap]);

        // 3. Sinkronisasi posisi 4 marker sudut + overlay poligon zona & label
        useEffect(() => {
          const overlayGroup = overlayGroupRef.current;
          if (!overlayGroup) return;

          // Sinkron posisi marker sudut (kecuali yang sedang digeser user)
          vertexMarkersRef.current.forEach((marker, idx) => {
            if (draggingIdxRef.current === idx) return;
            const target = polygon[idx];
            const cur = marker.getLatLng();
            if (
              Math.abs(cur.lat - target[0]) > 1e-7 ||
              Math.abs(cur.lng - target[1]) > 1e-7
            ) {
              marker.setLatLng(target);
            }
          });

          overlayGroup.clearLayers();
          const isSat = basemap === 'satellite';

          // Sub-zona sesuai template aktif
          for (const zone of zones) {
            const palette = ZONE_PALETTE[zone.zone_code];
            const isSelected = zone.zone_code === selectedZoneId;

            const subPoly = L.polygon(zone.polygon, {
              color: isSelected ? '#E19F15' : isSat ? '#FAFBF5' : '#325711',
              weight: isSelected ? 2.6 : 1.5,
              fillColor: palette.fill,
              fillOpacity: isSelected ? 0.38 : 0.24,
              dashArray: isSelected ? undefined : '5 4',
            });
            subPoly.on('click', () => onSelectZoneRef.current(zone.zone_code));
            subPoly.addTo(overlayGroup);
          }

          // Batas luar poligon 4 titik
          L.polygon(polygon, {
            interactive: false,
            color: isSat ? '#FAFBF5' : '#27460D',
            weight: 3,
            fillOpacity: 0,
          }).addTo(overlayGroup);

          // Label mengambang tiap zona
          for (const zone of zones) {
            const isSelected = zone.zone_code === selectedZoneId;
            const labelMarker = L.marker(zone.centroid, {
              icon: createZoneLabelIcon(zone, isSelected),
              zIndexOffset: isSelected ? 400 : 250,
            });
            labelMarker.on('click', () => onSelectZoneRef.current(zone.zone_code));
            labelMarker.addTo(overlayGroup);
          }
        }, [polygon, zones, selectedZoneId, basemap]);

        // 4. Fly-to saat user mencari lokasi / GPS / reset / isi data demo
        useEffect(() => {
          if (flyTrigger === 0) return;
          const map = mapRef.current;
          if (!map) return;

          const bounds = L.latLngBounds(polygonRef.current);
          map.flyToBounds(bounds, {
            padding: [48, 48],
            maxZoom: 18,
            duration: 0.75,
          });
      }, [flyTrigger]);

    const handleZoomIn = () => {
      mapRef.current?.zoomIn();
    };

      const handleZoomOut = () => {
        mapRef.current?.zoomOut();
      };

      const handleFit = () => {
        const map = mapRef.current;
        if (!map) return;
        const bounds = L.latLngBounds(polygon);
        map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 18, duration: 0.55 });
      };

      const handlePlaceHere = () => {
        const map = mapRef.current;
        if (!map) return;
        const center = map.getCenter();
        const nextQuad = createDefaultQuadAround(center.lat, center.lng, 108, 84);
        onPolygonDrag(nextQuad);
        onPolygonCommit(nextQuad);
      };

      const isSatellite = basemap === 'satellite';

      return (
          <div
            data-lenis-prevent
            className="relative isolate z-0 h-full w-full overflow-hidden rounded-2xl border border-[#C8D6BC] bg-[#E7F0DF]"
          >
            {/* Host DOM untuk Leaflet Native */}
            <div ref={mapHostRef} className="z-0 h-full w-full" />

            {/* Kontrol Kanan Atas */}
            <div className="absolute right-3 top-3 z-[450] flex flex-col gap-1.5">
              <div className="flex flex-col overflow-hidden rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5]/95 shadow-md backdrop-blur-sm">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  title="Perbesar peta"
                  aria-label="Perbesar peta"
                  className="flex h-8 w-8 items-center justify-center text-[#1F241D] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <div className="h-px bg-[#DCE2D7]" />
                <button
                  type="button"
                  onClick={handleZoomOut}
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

                  {/* Switcher Layer Peta (Satelit untuk Lahan | Peta Jalan OSM) */}
                  <div className="pointer-events-auto absolute left-3 top-3 z-[450]">
                    <div className="inline-flex items-center rounded-full border border-[#DCE2D7] bg-[#FAFBF5]/95 p-0.5 shadow-md backdrop-blur-sm">
                      <button
                        type="button"
                        onClick={() => setBasemap('satellite')}
                        className={
                          isSatellite
                            ? 'inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors cursor-pointer'
                            : 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#4E5B46] transition-colors hover:text-[#1F241D] cursor-pointer'
                        }
                      >
                        <Satellite className="h-3 w-3" />
                        <span>Satelit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBasemap('street')}
                        className={
                          !isSatellite
                            ? 'inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors cursor-pointer'
                            : 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#4E5B46] transition-colors hover:text-[#1F241D] cursor-pointer'
                        }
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
                            className={
                              isSelected
                                ? 'inline-flex items-center gap-1 rounded-full bg-[#325711] px-2 py-0.5 text-[10.5px] font-semibold text-white transition-colors cursor-pointer'
                                : 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer'
                            }
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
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
