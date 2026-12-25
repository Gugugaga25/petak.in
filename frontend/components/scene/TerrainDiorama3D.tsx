'use client';

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Html, Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle } from 'lucide-react';
import {
  CROP_COLORS,
  type CropType,
  type FarmRecord,
  type SceneState,
  type ZoneId,
  type ZonePhysicalProfile,
  type ZoneState,
} from '@/types/scene';
import {
  buildBottomCapGeometry,
  buildSoilStrataWallGeometries,
  buildZoneOutlinePoints,
  buildZoneTopGeometry,
  generateZoneCropInstances,
  geoQuadToWorldQuad,
  getZoneAnchorWorldPosition,
  getZoneSlicesForLayout,
  type ZoneSliceSpec,
} from '@/lib/geo/terrain3d';
import CropInstances from '@/components/scene/CropInstances';

export type SpatialLayerMode =
  | 'komoditas'
  | 'elevasi'
  | 'kelembapan'
  | 'drainase';

export interface TerrainDioramaHandle {
  resetCamera: () => void;
  setTopView: () => void;
  captureSnapshot: () => string | null;
}

interface TerrainDiorama3DProps {
  farm: FarmRecord;
  sceneState?: SceneState | null;
  previewCropsByZone?: Partial<Record<ZoneId, CropType>>;
  selectedZoneId: ZoneId;
  activeLayer: SpatialLayerMode;
  showSoilLayers: boolean;
  soilDepth: number;
  onSelectZone: (zoneId: ZoneId) => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(7.4, 6.2, 7.8);
const TOP_CAMERA_POS = new THREE.Vector3(0.01, 11.4, 0.01);
const CAMERA_TARGET = new THREE.Vector3(0, 0.3, 0);

const CROP_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai Rawit',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong',
};

const NEUTRAL_EXPLORE_COLORS: Record<ZoneId, string> = {
  'Z-A': '#C3D1AF',
  'Z-B': '#BACAA3',
  'Z-C': '#C8D6B5',
  'Z-D': '#B3C49B',
};

function getElevationColor(
  elev: number,
  minM: number,
  maxM: number
): string {
  const span = Math.max(1, maxM - minM);
  const ratio = Math.min(1, Math.max(0, (elev - minM) / span));
  if (ratio < 0.35) return '#7BA656';
  if (ratio < 0.7) return '#C9B14E';
  return '#C97B3A';
}

function getMoistureColor(level: ZonePhysicalProfile['moisture_level']): string {
  if (level === 'tinggi') return '#3B82A6';
  if (level === 'sedang') return '#5FA079';
  return '#CFA45A';
}

function getDrainageColor(score: number): string {
  if (score >= 75) return '#4F8F3D';
  if (score >= 60) return '#C59E3A';
  return '#C7613B';
}

function resolveZoneSurfaceColor(
  zonePhys: ZonePhysicalProfile,
  zoneAI: ZoneState | undefined,
  previewCrop: CropType | undefined,
  activeLayer: SpatialLayerMode,
  farm: FarmRecord
): string {
  if (activeLayer === 'elevasi') {
    return getElevationColor(
      zonePhys.elevation_avg,
      farm.elevation_grid.min_m,
      farm.elevation_grid.max_m
    );
  }
  if (activeLayer === 'kelembapan') {
    return getMoistureColor(zonePhys.moisture_level);
  }
  if (activeLayer === 'drainase') {
    return getDrainageColor(zonePhys.drainage_score);
  }

  // Layer Komoditas
  if (zoneAI) {
    if (zoneAI.crop === 'padi') return '#8AB544';
    if (zoneAI.crop === 'cabai_rawit') return '#C46841';
    if (zoneAI.crop === 'jagung') return '#D4AF3F';
    if (zoneAI.crop === 'tomat') return '#D88242';
    return '#9CA39B';
  }

  if (previewCrop && previewCrop !== 'kosong') {
    if (previewCrop === 'padi') return '#94BA53';
    if (previewCrop === 'cabai_rawit') return '#C97A54';
    if (previewCrop === 'jagung') return '#D9B957';
    if (previewCrop === 'tomat') return '#DE935A';
  }

  return NEUTRAL_EXPLORE_COLORS[zonePhys.zone_code];
}

interface CameraRigProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  targetPosRef: React.MutableRefObject<THREE.Vector3 | null>;
  onRegisterSnapshot: (fn: () => string | null) => void;
}

function CameraRig({
  controlsRef,
  targetPosRef,
  onRegisterSnapshot,
}: CameraRigProps) {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    onRegisterSnapshot(() => {
      try {
        // Snapshot WebGL on-demand tanpa preserveDrawingBuffer: true (NFR-01)
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });
  }, [gl, scene, camera, onRegisterSnapshot]);

  useFrame((_, delta) => {
    const desired = targetPosRef.current;
    if (!desired) return;

    const alpha = Math.min(1, delta * 6.5);
    camera.position.lerp(desired, alpha);
    controlsRef.current?.target.lerp(CAMERA_TARGET, alpha);
    controlsRef.current?.update();

    if (camera.position.distanceTo(desired) < 0.04) {
      camera.position.copy(desired);
      targetPosRef.current = null;
      controlsRef.current?.update();
    }
  });

  return null;
}

interface ZoneBlockMeshProps {
  farm: FarmRecord;
  slice: ZoneSliceSpec;
  zoneIndex: number;
  zonePhys: ZonePhysicalProfile;
  zoneAI?: ZoneState;
  previewCrop?: CropType;
  isSelected: boolean;
  activeLayer: SpatialLayerMode;
  worldQuad: ReturnType<typeof geoQuadToWorldQuad>;
  onSelect: () => void;
}

function ZoneBlockMesh({
  farm,
  slice,
  zoneIndex,
  zonePhys,
  zoneAI,
  previewCrop,
  isSelected,
  activeLayer,
  worldQuad,
  onSelect,
}: ZoneBlockMeshProps) {
  const topGeometry = useMemo(
    () => buildZoneTopGeometry(worldQuad, farm.elevation_grid, slice, 10, 10),
    [worldQuad, farm.elevation_grid, slice]
  );

  const outlinePoints = useMemo(
    () =>
      buildZoneOutlinePoints(
        worldQuad,
        farm.elevation_grid,
        slice,
        12,
        isSelected ? 0.045 : 0.025
      ),
    [worldQuad, farm.elevation_grid, slice, isSelected]
  );

  const anchorPos = useMemo(
    () => getZoneAnchorWorldPosition(worldQuad, farm.elevation_grid, slice),
    [worldQuad, farm.elevation_grid, slice]
  );

  const cropInstances = useMemo(
    () =>
      generateZoneCropInstances(
        worldQuad,
        farm.elevation_grid,
        slice,
        zoneIndex,
        farm.zone_count === 1 ? 9 : 5,
        farm.zone_count === 1 ? 9 : 5
      ),
    [worldQuad, farm.elevation_grid, slice, zoneIndex, farm.zone_count]
  );

  useEffect(() => {
    return () => {
      topGeometry.dispose();
    };
  }, [topGeometry]);

  const effectiveCrop: CropType =
    zoneAI?.crop ?? previewCrop ?? 'kosong';
  const surfaceColor = resolveZoneSurfaceColor(
    zonePhys,
    zoneAI,
    previewCrop,
    activeLayer,
    farm
  );

  const showCrops =
    activeLayer === 'komoditas' && effectiveCrop !== 'kosong';

  const layerSubLabel =
    activeLayer === 'elevasi'
      ? `${zonePhys.elevation_avg} mdpl`
      : activeLayer === 'kelembapan'
        ? `Lembap ${zonePhys.moisture_level}`
        : activeLayer === 'drainase'
          ? `Drainase ${zonePhys.drainage_score}/100 · ${zonePhys.slope_deg.toFixed(0)}°`
          : effectiveCrop !== 'kosong'
            ? CROP_LABELS[effectiveCrop]
            : `${zonePhys.area_hectares.toFixed(1)} ha`;

  const warningPin = zoneAI?.warning_pin;

  return (
    <group>
      {/* Permukaan Low-Poly Flat-Shaded */}
      <mesh
        geometry={topGeometry}
        receiveShadow
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <meshStandardMaterial
          color={surfaceColor}
          flatShading
          roughness={0.86}
          metalness={0.04}
          emissive={isSelected ? '#325711' : '#000000'}
          emissiveIntensity={isSelected ? 0.14 : 0}
        />
      </mesh>

      {/* Garis Batas Zona */}
      <Line
        points={outlinePoints}
        color={isSelected ? '#E19F15' : '#325711'}
        lineWidth={isSelected ? 2.8 : 1.3}
        transparent
        opacity={isSelected ? 1 : 0.65}
      />

      {/* Aset Tanaman InstancedMesh */}
      {showCrops && (
        <CropInstances crop={effectiveCrop} transforms={cropInstances} />
      )}

      {/* Label Zona & Warning Pin (<Html>) */}
      <Html
        position={anchorPos}
        center
        distanceFactor={11}
        zIndexRange={[20, 0]}
      >
        <div className="flex flex-col items-center gap-1 select-none pointer-events-auto">
          {warningPin && warningPin.severity !== 'low' && (
            <button
              type="button"
              onClick={onSelect}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm whitespace-nowrap cursor-pointer ${
                warningPin.severity === 'high'
                  ? 'border-[#FCA5A5] bg-[#FEF2F2]/95 text-[#B91C1C]'
                  : 'border-[#FCD34D] bg-[#FFFBEB]/95 text-[#B45309]'
              }`}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              <span>{warningPin.title}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSelect}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-md transition-transform hover:scale-105 whitespace-nowrap cursor-pointer ${
              isSelected
                ? 'border-[#E19F15] bg-[#27460D] text-[#FAFBF5]'
                : 'border-[#C5D5B8] bg-[#FAFBF5]/95 text-[#1F241D]'
            }`}
          >
            {effectiveCrop !== 'kosong' && activeLayer === 'komoditas' && (
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: CROP_COLORS[effectiveCrop] }}
              />
            )}
            <span>{zonePhys.zone_code}</span>
            <span
              className={`font-mono text-[10px] font-semibold ${
                isSelected ? 'text-[#DCE9C0]' : 'text-[#4E5B46]'
              }`}
            >
              {layerSubLabel}
            </span>
          </button>
        </div>
      </Html>
    </group>
  );
}

function DioramaSceneContent({
  farm,
  sceneState,
  previewCropsByZone,
  selectedZoneId,
  activeLayer,
  showSoilLayers,
  soilDepth,
  onSelectZone,
  controlsRef,
  targetPosRef,
  onRegisterSnapshot,
}: TerrainDiorama3DProps & CameraRigProps) {
  const worldQuad = useMemo(
    () => geoQuadToWorldQuad(farm.boundary_polygon),
    [farm.boundary_polygon]
  );

  const slices = useMemo(
    () => getZoneSlicesForLayout(farm.grid_layout),
    [farm.grid_layout]
  );

  const wallBands = useMemo(
    () =>
      buildSoilStrataWallGeometries(
        worldQuad,
        farm.elevation_grid,
        soilDepth,
        20
      ),
    [worldQuad, farm.elevation_grid, soilDepth]
  );

  const bottomCapGeometry = useMemo(
    () => buildBottomCapGeometry(worldQuad, soilDepth),
    [worldQuad, soilDepth]
  );

  useEffect(() => {
    return () => {
      wallBands.forEach((b) => b.geometry.dispose());
      bottomCapGeometry.dispose();
    };
  }, [wallBands, bottomCapGeometry]);

  const strataColors = useMemo(() => {
    const fallback = ['#6B4E2E', '#8C663E', '#A88459', '#C4A882'];
    return [0, 1, 2, 3].map(
      (i) => farm.soil_profile.strata_profile[i]?.color_hex ?? fallback[i]
    );
  }, [farm.soil_profile.strata_profile]);

  return (
    <>
      <color attach="background" args={['#E7F0DF']} />
      <fog attach="fog" args={['#E7F0DF', 18, 34]} />

      {/* Pencahayaan Natural Hangat */}
      <ambientLight intensity={0.72} color="#FFFDF7" />
      <hemisphereLight
        args={['#F6FAEE', '#7A684C', 0.45]}
      />
      <directionalLight
        position={[9, 14, 7]}
        intensity={1.15}
        color="#FFF9EB"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-7, 6, -6]} intensity={0.35} color="#DCE9C0" />

      <CameraRig
        controlsRef={controlsRef}
        targetPosRef={targetPosRef}
        onRegisterSnapshot={onRegisterSnapshot}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 0.3, 0]}
        enableDamping
        dampingFactor={0.07}
        minDistance={4.8}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2 - 0.04}
        onStart={() => {
          targetPosRef.current = null;
        }}
      />

      {/* Blok Diorama 3D Bervolume */}
      <group>
        {slices.map((slice, idx) => {
          const zonePhys =
            farm.zones.find((z) => z.zone_code === slice.zone_code) ??
            farm.zones[0];
          const zoneAI = sceneState?.zones.find(
            (z) => z.zone_id === slice.zone_code
          );

          if (!zonePhys) return null;

          return (
            <ZoneBlockMesh
              key={slice.zone_code}
              farm={farm}
              slice={slice}
              zoneIndex={idx}
              zonePhys={zonePhys}
              zoneAI={zoneAI}
              previewCrop={previewCropsByZone?.[slice.zone_code]}
              isSelected={selectedZoneId === slice.zone_code}
              activeLayer={activeLayer}
              worldQuad={worldQuad}
              onSelect={() => onSelectZone(slice.zone_code)}
            />
          );
        })}

        {/* 4 Pita Dinding Samping Lapisan Tanah + Tutup Bawah Datar */}
        {showSoilLayers && (
          <group>
            {wallBands.map((band) => (
              <mesh
                key={`strata-${band.layerIndex}`}
                geometry={band.geometry}
                receiveShadow
                castShadow
              >
                <meshStandardMaterial
                  color={strataColors[band.layerIndex]}
                  flatShading
                  roughness={0.94}
                  metalness={0.02}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}

            <mesh geometry={bottomCapGeometry} receiveShadow>
              <meshStandardMaterial
                color="#9C8464"
                flatShading
                roughness={0.95}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Grid Alas Spasial Halus di Bawah Blok 3D */}
      <Grid
        position={[0, showSoilLayers ? -soilDepth - 0.04 : -0.05, 0]}
        args={[26, 26]}
        cellSize={0.75}
        cellThickness={0.55}
        cellColor="#C2D2B4"
        sectionSize={3}
        sectionThickness={0.9}
        sectionColor="#9AB384"
        fadeDistance={22}
        fadeStrength={1.6}
        infiniteGrid
      />
    </>
  );
}

const TerrainDiorama3D = forwardRef<TerrainDioramaHandle, TerrainDiorama3DProps>(
  function TerrainDiorama3D(props, ref) {
    const controlsRef = useRef<OrbitControlsImpl | null>(null);
    const targetPosRef = useRef<THREE.Vector3 | null>(null);
    const snapshotFnRef = useRef<() => string | null>(() => null);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        targetPosRef.current = DEFAULT_CAMERA_POS.clone();
      },
      setTopView: () => {
        targetPosRef.current = TOP_CAMERA_POS.clone();
      },
      captureSnapshot: () => snapshotFnRef.current(),
    }));

    return (
      <div
        data-lenis-prevent
        className="relative isolate h-full w-full overflow-hidden rounded-2xl bg-[#E7F0DF]"
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [7.4, 6.2, 7.8], fov: 38, near: 0.1, far: 100 }}
          gl={{
            antialias: true,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance',
          }}
        >
          <DioramaSceneContent
            {...props}
            controlsRef={controlsRef}
            targetPosRef={targetPosRef}
            onRegisterSnapshot={(fn) => {
              snapshotFnRef.current = fn;
            }}
          />
        </Canvas>
      </div>
    );
  }
);

export default TerrainDiorama3D;
