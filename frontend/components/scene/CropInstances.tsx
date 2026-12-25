'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CropType } from '@/types/scene';
import type { CropInstanceTransform } from '@/lib/geo/terrain3d';

/**
 * Titik pasang aset .glb dari 3D Designer (ditaruh di `frontend/public/`).
 * Selama aset .glb belum tersedia, komponen ini merender geometri low-poly
 * ringan via `THREE.InstancedMesh` untuk menjaga 30–60 FPS.
 */
export const CROP_GLB_SLOTS: Record<Exclude<CropType, 'kosong'>, string> = {
  padi: '/models/padi.glb',
  cabai_rawit: '/models/cabai_rawit.glb',
  jagung: '/models/jagung.glb',
  tomat: '/models/tomat.glb',
};

interface CropInstancesProps {
  crop: CropType;
  transforms: CropInstanceTransform[];
}

export default function CropInstances({
  crop,
  transforms,
}: CropInstancesProps) {
  const stemRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const count = transforms.length;

  const { stemGeom, crownGeom, stemColor, crownColor, crownOffsetY } =
    useMemo(() => {
      if (crop === 'padi') {
        return {
          stemGeom: new THREE.ConeGeometry(0.11, 0.34, 5),
          crownGeom: new THREE.ConeGeometry(0.08, 0.16, 5),
          stemColor: '#5B8E1D',
          crownColor: '#A3C947',
          crownOffsetY: 0.22,
        };
      }
      if (crop === 'cabai_rawit') {
        return {
          stemGeom: new THREE.DodecahedronGeometry(0.12, 0),
          crownGeom: new THREE.SphereGeometry(0.045, 5, 5),
          stemColor: '#3D7A22',
          crownColor: '#DC2626',
          crownOffsetY: 0.17,
        };
      }
      if (crop === 'jagung') {
        return {
          stemGeom: new THREE.CylinderGeometry(0.035, 0.05, 0.42, 5),
          crownGeom: new THREE.ConeGeometry(0.075, 0.18, 5),
          stemColor: '#588B21',
          crownColor: '#EAB308',
          crownOffsetY: 0.36,
        };
      }
      // tomat
      return {
        stemGeom: new THREE.DodecahedronGeometry(0.13, 0),
        crownGeom: new THREE.SphereGeometry(0.055, 5, 5),
        stemColor: '#467D24',
        crownColor: '#F97316',
        crownOffsetY: 0.17,
      };
    }, [crop]);

  useEffect(() => {
    return () => {
      stemGeom.dispose();
      crownGeom.dispose();
    };
  }, [stemGeom, crownGeom]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const stemMesh = stemRef.current;
    const crownMesh = crownRef.current;

    if (!stemMesh || !crownMesh) return;

    transforms.forEach((t, i) => {
      const baseLift = crop === 'jagung' ? 0.2 : 0.12;
      dummy.position.set(t.x, t.y + baseLift * t.scale, t.z);
      dummy.rotation.set(0, t.rotationY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      stemMesh.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + crownOffsetY * t.scale, t.z);
      dummy.rotation.set(0, t.rotationY + 0.4, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      crownMesh.setMatrixAt(i, dummy.matrix);
    });

    stemMesh.instanceMatrix.needsUpdate = true;
    crownMesh.instanceMatrix.needsUpdate = true;
  }, [transforms, crop, crownOffsetY]);

  if (crop === 'kosong' || count === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={stemRef}
        args={[stemGeom, undefined, count]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={stemColor}
          flatShading
          roughness={0.85}
        />
      </instancedMesh>
      <instancedMesh
        ref={crownRef}
        args={[crownGeom, undefined, count]}
        castShadow
      >
        <meshStandardMaterial
          color={crownColor}
          flatShading
          roughness={0.75}
        />
      </instancedMesh>
    </group>
  );
}
