"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { Cpu, RotateCcw, Eye } from "lucide-react";

type ZoneInfo = {
  id: string;
  label: string;
  crop: string;
  color: string;
  textColor: string;
  height: number;
  info: string;
  risk: "Rendah" | "Sedang" | "Tinggi";
};

const ZONES: ZoneInfo[] = [
  {
    id: "Z-A",
    label: "Z-A Padi",
    crop: "Padi",
    color: "var(--crop-padi)",
    textColor: "#FFFFFF",
    height: 18,
    info: "Elevasi rendah · Drainase 72 · Tren Stabil",
    risk: "Rendah",
  },
  {
    id: "Z-B",
    label: "Z-B Cabai",
    crop: "Cabai",
    color: "var(--crop-cabai)",
    textColor: "#FFFFFF",
    height: 28,
    info: "Drainase cepat · Permintaan Tinggi",
    risk: "Sedang",
  },
  {
    id: "Z-C",
    label: "Z-C Jagung",
    crop: "Jagung",
    color: "var(--crop-jagung)",
    textColor: "#1D3209",
    height: 22,
    info: "Kelembapan sedang · Tren Stabil",
    risk: "Rendah",
  },
  {
    id: "Z-D",
    label: "Z-D Kedelai",
    crop: "Kedelai",
    color: "var(--crop-kedelai)",
    textColor: "#FFFFFF",
    height: 16,
    info: "Area datar · Perlu pantau kelembapan",
    risk: "Tinggi",
  },
];

export default function InteractiveLandPreview() {
  const [rotate, setRotate] = useState({ x: 58, z: -38 });
  const [isDragging, setIsDragging] = useState(false);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const lastPos = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    lastPos.current = { x: e.clientX, y: e.clientY };

    setRotate((prev) => ({
      x: Math.max(20, Math.min(80, prev.x - dy * 0.45)),
      z: prev.z + dx * 0.55,
    }));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const activeZone = ZONES.find((z) => z.id === selectedZone);

  return (
    <div className="rounded-3xl bg-[var(--surface-elevated)] border border-[var(--outline)] p-5 shadow-sm">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative rounded-2xl bg-[var(--bg-base)] h-72 flex flex-col items-center justify-center overflow-hidden border border-[var(--outline)] select-none touch-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        style={{ perspective: "900px" }}
      >
        {/* Kontrol Kamera Mini */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          <span className="bg-[var(--surface)]/90 backdrop-blur-md px-2.5 py-1 rounded-full border border-[var(--outline)] text-[10px] font-mono text-[var(--text-muted)]">
            Geser untuk putar · Klik zona
          </span>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRotate({ x: 20, z: 0 });
              }}
              title="Tampilan Atas"
              className="p-1.5 rounded-full bg-[var(--surface)]/90 border border-[var(--outline)] text-[var(--primary)] hover:bg-[var(--surface)] transition-colors shadow-sm"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRotate({ x: 58, z: -38 });
                setSelectedZone(null);
              }}
              title="Reset Kamera"
              className="p-1.5 rounded-full bg-[var(--surface)]/90 border border-[var(--outline)] text-[var(--primary)] hover:bg-[var(--surface)] transition-colors shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Panggung 3D Isometrik */}
        <div
          className="relative grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#C2D4A3]/60 border border-white/40 shadow-2xl"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${rotate.x}deg) rotateZ(${rotate.z}deg)`,
            transition: isDragging ? "none" : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Ketebalan Alas Tanah */}
          <div
            className="absolute inset-0 rounded-xl bg-[#7A6A4E] pointer-events-none"
            style={{ transform: "translateZ(-14px)" }}
          />

          {ZONES.map((zone) => {
            const isSelected = selectedZone === zone.id;
            const lift = isSelected ? zone.height + 10 : zone.height;

            return (
              <button
                key={zone.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedZone(isSelected ? null : zone.id);
                }}
                style={{
                  transformStyle: "preserve-3d",
                  transform: `translateZ(${lift}px)`,
                  backgroundColor: zone.color,
                  color: zone.textColor,
                  transition: "transform 0.25s ease, box-shadow 0.25s ease",
                }}
                className={`relative w-24 h-20 rounded-lg border flex flex-col items-center justify-center font-mono font-bold text-[10px] shadow-md hover:brightness-105 cursor-pointer ${
                  isSelected
                    ? "border-white ring-2 ring-white/80"
                    : "border-white/40"
                }`}
              >
                {/* Pin Peringatan Risiko */}
                {zone.risk !== "Rendah" && (
                  <span
                    className={`absolute -top-2 -right-2 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center shadow-sm border border-white ${
                      zone.risk === "Tinggi"
                        ? "bg-[var(--error)] text-white"
                        : "bg-[var(--warning)] text-[#1D3209]"
                    }`}
                  >
                    !
                  </span>
                )}

                <span>{zone.label}</span>
                <span className="text-[8px] font-normal opacity-85 mt-0.5">
                  Risiko: {zone.risk}
                </span>
              </button>
            );
          })}
        </div>

        {/* Info Zona Aktif / Tombol Workspace */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
          {activeZone ? (
            <div className="bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-[var(--outline)] text-[10px] text-[var(--on-surface)] shadow-sm truncate">
              <strong className="font-mono text-[var(--primary)]">
                {activeZone.id}:
              </strong>{" "}
              {activeZone.info}
            </div>
          ) : (
            <div />
          )}

          <Link
            href="/workspace"
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 inline-flex items-center gap-1.5 bg-[var(--surface)]/95 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[var(--outline)] text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--surface)] hover:-translate-y-0.5 transition-all duration-200 shadow-sm"
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Jalankan Kanvas WebGL</span>
          </Link>
        </div>
      </div>
    </div>
  );
}