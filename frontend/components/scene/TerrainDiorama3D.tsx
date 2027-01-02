'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle } from 'lucide-react';
import {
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
  setIsometricView: () => void;
  focusZone: (zoneId: ZoneId) => void;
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
  stableCanvasWidth?: number | null;
  isCompactViewport?: boolean;
  onSelectZone: (zoneId: ZoneId) => void;
}

interface AnchorInfo {
  zoneCode: ZoneId;
  position: [number, number, number];
}

interface ProjectedLabelPos {
  zoneCode: ZoneId;
  x: number;
  y: number;
  visible: boolean;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(7.6, 5.8, 7.6);
const ISOMETRIC_CAMERA_POS = new THREE.Vector3(6.8, 5.2, 8.2);
const TOP_CAMERA_POS = new THREE.Vector3(0.01, 11.4, 0.01);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0.25, 0);

const CROP_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong',
};

const NEUTRAL_EXPLORE_COLORS: Record<ZoneId, string> = {
  'Z-A': '#D5D46B',
  'Z-B': '#76B041',
  'Z-C': '#D8C54E',
  'Z-D': '#8FC14E',
};

function getElevationColor(elev: number, minM: number, maxM: number): string {
  const span = Math.max(1, maxM - minM);
  const ratio = Math.min(1, Math.max(0, (elev - minM) / span));
  if (ratio < 0.35) return '#6CA843';
  if (ratio < 0.7) return '#D2BE49';
  return '#CF7E3B';
}

function getMoistureColor(
  level: ZonePhysicalProfile['moisture_level']
): string {
  if (level === 'tinggi') return '#3483A8';
  if (level === 'sedang') return '#5FA579';
  return '#CFA558';
}

function getDrainageColor(score: number): string {
  if (score >= 75) return '#4E943B';
  if (score >= 60) return '#C9A33A';
  return '#C9623B';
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

  // Warna permukaan mengikuti skala kesesuaian / komoditas yang harmonis dengan alam
  if (zoneAI) {
    const score = zoneAI.suitability_score;
    if (score !== null) {
      if (score >= 82) return '#6DA93E'; // Sangat Sesuai (hijau subur)
      if (score >= 70) return '#9AC64B'; // Sesuai (hijau cerah)
      if (score >= 55) return '#DFC74C'; // Cukup Sesuai (kuning hangat)
      if (score >= 40) return '#E0923A'; // Kurang Sesuai (oranye)
      return '#D25848'; // Berisiko Tinggi (merah tanah)
    }
    if (zoneAI.crop === 'padi') return '#76B041';
    if (zoneAI.crop === 'cabai_rawit') return '#C46841';
    if (zoneAI.crop === 'jagung') return '#DEC64D';
    if (zoneAI.crop === 'tomat') return '#D98542';
    return '#9CA39B';
  }

  if (previewCrop && previewCrop !== 'kosong') {
    if (previewCrop === 'padi') return '#7DB44A';
    if (previewCrop === 'cabai_rawit') return '#C97A54';
    if (previewCrop === 'jagung') return '#DFC852';
    if (previewCrop === 'tomat') return '#DE935A';
  }

  return NEUTRAL_EXPLORE_COLORS[zonePhys.zone_code];
}

/**
 * Buat tekstur noise tanah organik ringan di memori (tanpa download aset eksternal).
 */
function createSoilGrainTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle horizontal sedimentary streaks & grain
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * 128;
    const y = rand() * 128;
    const r = 0.8 + rand() * 2.4;
    const alpha = 0.05 + rand() * 0.12;
    ctx.fillStyle = rand() > 0.5 ? `rgba(45,28,14,${alpha})` : `rgba(255,244,224,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 18; i++) {
    const y = rand() * 128;
    ctx.fillStyle = `rgba(60,38,20,${0.04 + rand() * 0.07})`;
    ctx.fillRect(0, y, 128, 1 + rand() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

interface CameraAndProjectorProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  targetPosRef: React.MutableRefObject<THREE.Vector3 | null>;
  targetLookRef: React.MutableRefObject<THREE.Vector3 | null>;
  isCompactViewport?: boolean;
  anchors: AnchorInfo[];
  onProjectLabels: (projected: ProjectedLabelPos[]) => void;
  onCompassRotate: (deg: number) => void;
  onRegisterSnapshot: (fn: () => string | null) => void;
}

function CameraAndLabelProjector({
  controlsRef,
  targetPosRef,
  targetLookRef,
  isCompactViewport = false,
  anchors,
  onProjectLabels,
  onCompassRotate,
  onRegisterSnapshot,
}: CameraAndProjectorProps) {
  const { gl, scene, camera, size } = useThree();
  const projectedVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    onRegisterSnapshot(() => {
      const SNAP_W = 1200;
      const SNAP_H = 480;
      const prevSize = new THREE.Vector2();
      gl.getSize(prevSize);
      const prevPixelRatio = gl.getPixelRatio();

      try {
        const snapCam = camera.clone();
        if (snapCam instanceof THREE.PerspectiveCamera) {
          snapCam.aspect = SNAP_W / SNAP_H;
          snapCam.zoom = Math.min(snapCam.zoom, 0.88);
          snapCam.updateProjectionMatrix();
        }

        gl.setPixelRatio(1);
        gl.setSize(SNAP_W, SNAP_H, false);
        gl.render(scene, snapCam);

        // Komposit ke kanvas 2D dengan latar langit-hijau khas Petak.in agar rapi penuh kiri-kanan
        const outCanvas = document.createElement('canvas');
        outCanvas.width = SNAP_W;
        outCanvas.height = SNAP_H;
        const ctx = outCanvas.getContext('2d');
        if (!ctx) {
          return gl.domElement.toDataURL('image/png');
        }

        const grad = ctx.createLinearGradient(0, 0, 0, SNAP_H);
        grad.addColorStop(0, '#D4E4EE');
        grad.addColorStop(0.42, '#E2EDD6');
        grad.addColorStop(0.74, '#E5F0D6');
        grad.addColorStop(1, '#DAE8C6');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, SNAP_W, SNAP_H);
        ctx.drawImage(gl.domElement, 0, 0, SNAP_W, SNAP_H);

        return outCanvas.toDataURL('image/png');
      } catch {
        return null;
      } finally {
        gl.setPixelRatio(prevPixelRatio);
        gl.setSize(prevSize.x, prevSize.y, false);
        gl.render(scene, camera);
      }
    });
  }, [gl, scene, camera, onRegisterSnapshot]);

  useFrame((state, delta) => {
    const activeCam = state.camera;
    if (activeCam instanceof THREE.PerspectiveCamera) {
      const targetZoom = isCompactViewport ? 0.86 : 1;
      if (Math.abs(activeCam.zoom - targetZoom) > 0.001) {
        const zoomAlpha = Math.min(1, delta * 7.5);
        const nextZoom = THREE.MathUtils.lerp(
          activeCam.zoom,
          targetZoom,
          zoomAlpha
        );
        activeCam.zoom =
          Math.abs(nextZoom - targetZoom) <= 0.001 ? targetZoom : nextZoom;
        activeCam.updateProjectionMatrix();
      }
    }

    const desired = targetPosRef.current;
    const desiredLook = targetLookRef.current;
    if (desired || desiredLook) {
      const alpha = Math.min(1, delta * 6.5);
      if (desired) camera.position.lerp(desired, alpha);
      if (desiredLook && controlsRef.current) {
        controlsRef.current.target.lerp(desiredLook, alpha);
      }
      controlsRef.current?.update();

      const posDone = !desired || camera.position.distanceTo(desired) < 0.04;
      const lookDone =
        !desiredLook ||
        !controlsRef.current ||
        controlsRef.current.target.distanceTo(desiredLook) < 0.04;

      if (posDone && lookDone) {
        if (desired) camera.position.copy(desired);
        if (desiredLook && controlsRef.current) {
          controlsRef.current.target.copy(desiredLook);
        }
        targetPosRef.current = null;
        targetLookRef.current = null;
        controlsRef.current?.update();
      }
    }

    // Update compass heading from camera azimuth around target
    const target = controlsRef.current?.target ?? DEFAULT_CAMERA_TARGET;
    const dx = camera.position.x - target.x;
    const dz = camera.position.z - target.z;
    const azimuthDeg = (Math.atan2(dx, dz) * 180) / Math.PI;
    onCompassRotate(azimuthDeg);

    const projected: ProjectedLabelPos[] = anchors.map((anchor) => {
      projectedVec.set(
        anchor.position[0],
        anchor.position[1],
        anchor.position[2]
      );
      projectedVec.project(camera);

      const visible = projectedVec.z >= -1 && projectedVec.z <= 1;
      const x = (projectedVec.x * 0.5 + 0.5) * size.width;
      const y = (-projectedVec.y * 0.5 + 0.5) * size.height;
      return { zoneCode: anchor.zoneCode, x, y, visible };
    });

    onProjectLabels(projected);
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
    () => buildZoneTopGeometry(worldQuad, farm.elevation_grid, slice, 12, 12),
    [worldQuad, farm.elevation_grid, slice]
  );

  const outlinePoints = useMemo(
    () =>
      buildZoneOutlinePoints(
        worldQuad,
        farm.elevation_grid,
        slice,
        14,
        isSelected ? 0.05 : 0.03
      ),
    [worldQuad, farm.elevation_grid, slice, isSelected]
  );

  const cropInstances = useMemo(
    () =>
      generateZoneCropInstances(
        worldQuad,
        farm.elevation_grid,
        slice,
        zoneIndex,
        farm.zone_count === 1 ? 9 : 6,
        farm.zone_count === 1 ? 9 : 6
      ),
    [worldQuad, farm.elevation_grid, slice, zoneIndex, farm.zone_count]
  );

  useEffect(() => {
    return () => {
      topGeometry.dispose();
    };
  }, [topGeometry]);

  const effectiveCrop: CropType = zoneAI?.crop ?? previewCrop ?? 'kosong';
  const surfaceColor = resolveZoneSurfaceColor(
    zonePhys,
    zoneAI,
    previewCrop,
    activeLayer,
    farm
  );
  const showCrops = activeLayer === 'komoditas' && effectiveCrop !== 'kosong';

  return (
    <group>
      {/* Permukaan Topografi */}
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
          roughness={0.82}
          metalness={0.02}
          emissive={isSelected ? '#3B6E14' : '#000000'}
          emissiveIntensity={isSelected ? 0.14 : 0}
        />
      </mesh>

      {/* Garis Batas Zona Putih Tegas seperti mockup */}
      <Line
        points={outlinePoints}
        color={isSelected ? '#FFFFFF' : '#F4F8EC'}
        lineWidth={isSelected ? 3.2 : 1.8}
        transparent
        opacity={isSelected ? 1 : 0.85}
      />

      {/* Aset Tanaman InstancedMesh */}
      {showCrops && (
        <CropInstances crop={effectiveCrop} transforms={cropInstances} />
      )}
    </group>
  );
}

interface DioramaSceneContentProps extends TerrainDiorama3DProps {
  worldQuad: ReturnType<typeof geoQuadToWorldQuad>;
  slices: ZoneSliceSpec[];
  anchors: AnchorInfo[];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  targetPosRef: React.MutableRefObject<THREE.Vector3 | null>;
  targetLookRef: React.MutableRefObject<THREE.Vector3 | null>;
  onProjectLabels: (projected: ProjectedLabelPos[]) => void;
  onCompassRotate: (deg: number) => void;
  onRegisterSnapshot: (fn: () => string | null) => void;
}

function DioramaSceneContent({
  farm,
  sceneState,
  previewCropsByZone,
  selectedZoneId,
  activeLayer,
  showSoilLayers,
  soilDepth,
  isCompactViewport,
  onSelectZone,
  worldQuad,
  slices,
  anchors,
  controlsRef,
  targetPosRef,
  targetLookRef,
  onProjectLabels,
  onCompassRotate,
  onRegisterSnapshot,
}: DioramaSceneContentProps) {
  const wallBands = useMemo(
    () =>
      buildSoilStrataWallGeometries(
        worldQuad,
        farm.elevation_grid,
        soilDepth,
        22
      ),
    [worldQuad, farm.elevation_grid, soilDepth]
  );

  const bottomCapGeometry = useMemo(
    () => buildBottomCapGeometry(worldQuad, soilDepth),
    [worldQuad, soilDepth]
  );

  const soilTexture = useMemo(() => createSoilGrainTexture(), []);

  useEffect(() => {
    return () => {
      wallBands.forEach((b) => b.geometry.dispose());
      bottomCapGeometry.dispose();
      soilTexture?.dispose();
    };
  }, [wallBands, bottomCapGeometry, soilTexture]);

  const strataColors = useMemo(() => {
    const fallback = ['#5D3F22', '#825B34', '#9E7447', '#C09F72'];
    return [0, 1, 2, 3].map(
      (i) => farm.soil_profile.strata_profile[i]?.color_hex ?? fallback[i]
    );
  }, [farm.soil_profile.strata_profile]);

  return (
    <>
      <fog attach="fog" args={['#E5EFE0', 28, 66]} />

      {/* Pencahayaan Matahari Pagi yang Hangat & Alami */}
      <ambientLight intensity={0.68} color="#FFFBF0" />
      <hemisphereLight args={['#EAF3FF', '#7B6547', 0.6]} />
      <directionalLight
        position={[9.5, 13, 6.5]}
        intensity={1.35}
        color="#FFF5DE"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0004}
      />
      <directionalLight
        position={[-7, 6, -6]}
        intensity={0.42}
        color="#D5E8B8"
      />

      <CameraAndLabelProjector
        controlsRef={controlsRef}
        targetPosRef={targetPosRef}
        targetLookRef={targetLookRef}
        isCompactViewport={isCompactViewport}
        anchors={anchors}
        onProjectLabels={onProjectLabels}
        onCompassRotate={onCompassRotate}
        onRegisterSnapshot={onRegisterSnapshot}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, 0.25, 0]}
        enableDamping
        dampingFactor={0.07}
        minDistance={4.8}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2 - 0.04}
        onStart={() => {
          targetPosRef.current = null;
          targetLookRef.current = null;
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

        {/* 4 Pita Dinding Samping Lapisan Tanah bertekstur organik */}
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
                  map={soilTexture ?? undefined}
                  roughness={0.94}
                  metalness={0.02}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}

            <mesh geometry={bottomCapGeometry} receiveShadow>
              <meshStandardMaterial
                color="#8E7554"
                roughness={0.96}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Grid Alas Spasial Halus di Bawah Blok */}
      <Grid
        position={[0, showSoilLayers ? -soilDepth - 0.04 : -0.05, 0]}
        args={[85, 85]}
        cellSize={0.9}
        cellThickness={0.55}
        cellColor="#B5C9A0"
        sectionSize={3.6}
        sectionThickness={0.95}
        sectionColor="#8AA670"
        fadeDistance={48}
        fadeStrength={1.0}
        infiniteGrid
      />
    </>
  );
}

const TerrainDiorama3D = forwardRef<
  TerrainDioramaHandle,
  TerrainDiorama3DProps
>(function TerrainDiorama3D(props, ref) {
  const {
    farm,
    sceneState,
    previewCropsByZone,
    selectedZoneId,
    activeLayer,
    stableCanvasWidth,
    onSelectZone,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const targetPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookRef = useRef<THREE.Vector3 | null>(null);
  const snapshotFnRef = useRef<() => string | null>(() => null);
  const labelRefs = useRef<Partial<Record<ZoneId, HTMLDivElement | null>>>({});
  const compassArrowRef = useRef<HTMLDivElement | null>(null);

  const worldQuad = useMemo(
    () => geoQuadToWorldQuad(farm.boundary_polygon),
    [farm.boundary_polygon]
  );

  const slices = useMemo(
    () => getZoneSlicesForLayout(farm.grid_layout),
    [farm.grid_layout]
  );

  const anchors = useMemo<AnchorInfo[]>(
    () =>
      slices.map((slice) => ({
        zoneCode: slice.zone_code,
        position: getZoneAnchorWorldPosition(
          worldQuad,
          farm.elevation_grid,
          slice
        ),
      })),
    [slices, worldQuad, farm.elevation_grid]
  );

  const registerSnapshot = useCallback((fn: () => string | null) => {
    snapshotFnRef.current = fn;
  }, []);

  const handleCompassRotate = useCallback((deg: number) => {
    if (!compassArrowRef.current) return;
    compassArrowRef.current.style.transform = `rotate(${(-deg).toFixed(1)}deg)`;
  }, []);

  const handleProjectLabels = useCallback(
    (projected: ProjectedLabelPos[]) => {
      for (const item of projected) {
        const el = labelRefs.current[item.zoneCode];
        if (!el) continue;

        if (!item.visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    },
    []
  );

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      targetPosRef.current = DEFAULT_CAMERA_POS.clone();
      targetLookRef.current = DEFAULT_CAMERA_TARGET.clone();
    },
    setIsometricView: () => {
      targetPosRef.current = ISOMETRIC_CAMERA_POS.clone();
      targetLookRef.current = DEFAULT_CAMERA_TARGET.clone();
    },
    setTopView: () => {
      targetPosRef.current = TOP_CAMERA_POS.clone();
      targetLookRef.current = DEFAULT_CAMERA_TARGET.clone();
    },
    focusZone: (zoneId: ZoneId) => {
      const targetAnchor = anchors.find((a) => a.zoneCode === zoneId);
      if (!targetAnchor) return;
      const [ax, ay, az] = targetAnchor.position;
      targetLookRef.current = new THREE.Vector3(ax, ay - 0.35, az);
      targetPosRef.current = new THREE.Vector3(ax + 4.4, ay + 4.2, az + 4.8);
    },
    captureSnapshot: () => snapshotFnRef.current(),
  }));

  return (
    <div
      data-lenis-prevent
      className="relative isolate h-full w-full overflow-hidden rounded-3xl"
      style={{
        background:
          'linear-gradient(180deg, #CFE0EC 0%, #DFEAD6 38%, #E4EFD4 65%, #D8E6C3 100%)',
      }}
    >
      {/* Horizon Mountain Silhouette SVG Backdrop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 top-0 h-[44%] w-full opacity-55"
      >
        <path
          d="M0 245 Q150 180 310 215 T640 165 T940 198 T1200 160 L1200 320 L0 320 Z"
          fill="#9EB8BE"
          opacity="0.35"
        />
        <path
          d="M0 270 Q180 210 380 242 T760 215 T1200 228 L1200 320 L0 320 Z"
          fill="#B6CAA6"
          opacity="0.5"
        />
      </svg>

      {/* Soft Radial Highlight di Tengah Diorama */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,253,245,0.42) 0%, rgba(255,253,245,0) 62%)',
        }}
      />

      {/* Stage WebGL & Label Terpusat: lebar tetap saat panel PANDU slide agar 0 WebGL resize lag (60 FPS smooth) */}
      <div
        style={
          stableCanvasWidth
            ? { width: `${stableCanvasWidth}px` }
            : undefined
        }
        className={
          stableCanvasWidth
            ? 'absolute inset-y-0 left-1/2 -translate-x-1/2 will-change-transform'
            : 'relative h-full w-full'
        }
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [7.6, 5.8, 7.6], fov: 36, near: 0.1, far: 140 }}
          gl={{
            alpha: true,
            antialias: true,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance',
          }}
        >
          <DioramaSceneContent
            {...props}
            worldQuad={worldQuad}
            slices={slices}
            anchors={anchors}
            controlsRef={controlsRef}
            targetPosRef={targetPosRef}
            targetLookRef={targetLookRef}
            onProjectLabels={handleProjectLabels}
            onCompassRotate={handleCompassRotate}
            onRegisterSnapshot={registerSnapshot}
          />
        </Canvas>

        {/* Overlay Label Zona & Warning Pin (Stacked Pill Style seperti mockup) */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {slices.map((slice) => {
            const zonePhys =
              farm.zones.find((z) => z.zone_code === slice.zone_code) ??
              farm.zones[0];
            if (!zonePhys) return null;

            const zoneAI = sceneState?.zones.find(
              (z) => z.zone_id === slice.zone_code
            );
            const previewCrop = previewCropsByZone?.[slice.zone_code];
            const effectiveCrop: CropType =
              zoneAI?.crop ?? previewCrop ?? 'kosong';
            const isSelected = selectedZoneId === slice.zone_code;
            const warningPin = zoneAI?.warning_pin;

            const layerSubLabel =
              activeLayer === 'elevasi'
                ? `${zonePhys.elevation_avg} mdpl`
                : activeLayer === 'kelembapan'
                  ? `Lembap ${zonePhys.moisture_level}`
                  : activeLayer === 'drainase'
                    ? `Drainase ${zonePhys.drainage_score}`
                    : effectiveCrop !== 'kosong'
                      ? `${CROP_LABELS[effectiveCrop]} · ${zonePhys.elevation_avg} mdpl`
                      : `${zonePhys.elevation_avg} mdpl`;

            return (
              <div
                key={`overlay-${slice.zone_code}`}
                ref={(el) => {
                  labelRefs.current[slice.zone_code] = el;
                }}
                style={{ opacity: 0, willChange: 'transform' }}
                className="absolute left-0 top-0 flex flex-col items-center gap-1 select-none"
              >
                {warningPin && warningPin.severity !== 'low' && (
                  <button
                    type="button"
                    onClick={() => onSelectZone(slice.zone_code)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm whitespace-nowrap cursor-pointer ${warningPin.severity === 'high'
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
                  onClick={() => onSelectZone(slice.zone_code)}
                  className={`flex min-w-[78px] flex-col items-center rounded-xl px-3 py-1.5 shadow-[0_8px_20px_-6px_rgba(29,44,17,0.22)] backdrop-blur-md transition-transform hover:scale-105 whitespace-nowrap cursor-pointer ${isSelected
                    ? 'bg-[#213B0C]/85 text-[#FAFBF5]'
                    : 'bg-white/65 text-[#1D2C11]'
                    }`}
                >
                  <span className="text-[11.5px] font-bold leading-tight tracking-tight">
                    {zonePhys.zone_code}
                  </span>
                  <span
                    className={`text-[10.5px] font-medium leading-tight tabular-nums ${isSelected ? 'text-[#DCE9C0]' : 'text-[#58654E]'
                      }`}
                  >
                    {layerSubLabel}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Kompas Utara (N) Dinamis di Kiri Atas Canvas (Selalu tetap menempel di sudut kiri viewport) */}
      <div
        aria-label="Indikator arah utara"
        className="pointer-events-none absolute left-4 top-[70px] z-20 flex h-11 w-11 flex-col items-center justify-center rounded-full bg-white/55 shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md"
      >
        <span className="text-[10px] font-bold leading-none text-[#1F241D]">
          N
        </span>
        <div
          ref={compassArrowRef}
          className="mt-0.5 flex h-5 w-5 items-center justify-center transition-transform duration-75"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path d="M12 2L16.5 13H7.5L12 2Z" fill="#2E3629" />
            <path d="M12 22L7.5 13H16.5L12 22Z" fill="#B5C2AA" />
          </svg>
        </div>
      </div>
    </div >
  );
});

export default TerrainDiorama3D;
