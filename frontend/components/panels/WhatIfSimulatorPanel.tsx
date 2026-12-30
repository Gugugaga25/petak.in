'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bot,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
  Zap,
} from 'lucide-react';
import {
  CROP_COLORS,
  type FarmRecord,
  type PlantedCrop,
  type SceneState,
  type ZoneId,
} from '@/types/scene';
import type { WhatIfChatEntry } from '@/store/useFarmStore';

const CROP_LABELS: Record<PlantedCrop, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai Rawit',
  jagung: 'Jagung',
  tomat: 'Tomat',
};

interface WhatIfSimulatorPanelProps {
  farm: FarmRecord;
  activeScene: SceneState | null;
  selectedZoneId: ZoneId;
  history: WhatIfChatEntry[];
  isRunning: boolean;
  runningStep: string | null;
  onSubmitPrompt: (prompt: string, forceRegenerate?: boolean) => void;
  onResetSimulation: () => void;
  onApplyAlternative: (zoneId: ZoneId, crop: PlantedCrop) => void;
  onClose?: () => void;
}

export default function WhatIfSimulatorPanel({
  farm,
  activeScene,
  selectedZoneId,
  history,
  isRunning,
  runningStep,
  onSubmitPrompt,
  onResetSimulation,
  onApplyAlternative,
  onClose,
}: WhatIfSimulatorPanelProps) {
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const quickPrompts = useMemo<string[]>(() => {
    const targetZone =
      activeScene?.zones.find((z) => z.zone_id === selectedZoneId) ??
      activeScene?.zones[0];
    const zoneLabel = (targetZone?.zone_id ?? selectedZoneId).replace(
      'Z-',
      'Zona '
    );
    const swapTarget: PlantedCrop =
      targetZone?.crop === 'jagung' ? 'cabai_rawit' : 'jagung';

    const distinctCrops = new Set(
      (activeScene?.zones ?? [])
        .map((z) => z.crop)
        .filter((c) => c !== 'kosong')
    );

    const prompts: string[] = [
      'Ubah ' + zoneLabel + ' ke ' + CROP_LABELS[swapTarget],
      'Simulasikan kemarau panjang',
    ];

    if (distinctCrops.size <= 1) {
      prompts.push('Saran alternatif jika hujan ekstrem');
    } else {
      prompts.push('Pasokan cabai melonjak (oversupply)');
    }

    return prompts;
  }, [activeScene, selectedZoneId]);

  const handleSend = (promptText: string, forceRegenerate = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || isRunning) return;
    setInputText('');
    onSubmitPrompt(trimmed, forceRegenerate);
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  };

  const canReset = Boolean(activeScene && activeScene.revision > 1);
  const exampleZone = (
    farm.zones[1]?.zone_code ??
    farm.zones[0]?.zone_code ??
    'Z-A'
  ).replace('Z-', 'Zona ');

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-[#E3E9DC] bg-white shadow-[0_18px_48px_-12px_rgba(29,44,17,0.22)]">
      {/* Header Hijau Tua senada dengan Analisis Zona */}
      <div className="bg-[#2D5512] px-5 py-3.5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-[16px] font-bold tracking-tight text-white">
                Diskusi dengan Petak AI
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-[#DCE9C0]">
              Simulasi skenario tanam &amp; cuaca secara interaktif
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canReset && (
              <button
                type="button"
                onClick={onResetSimulation}
                title="Kembalikan ke hasil Analyze & Plan awal"
                className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="Tutup popup chat"
                aria-label="Tutup popup chat"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Body dengan jarak antar elemen lega */}
      <div className="flex flex-col gap-4 bg-[#FAFBF7] p-4">
        {/* Quick Prompts Dinamis */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#58654E]">
            Topik Cepat
          </p>
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={isRunning}
                onClick={() => handleSend(qp)}
                className="rounded-full border border-[#DDE5D5] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#243419] shadow-[0_1px_4px_rgba(34,58,16,0.04)] transition-all hover:border-[#2D5512] hover:bg-[#EDF4E4] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {qp}
              </button>
            ))}
          </div>
        </div>

        {/* Area Riwayat Diskusi */}
        <div
          ref={scrollRef}
          data-lenis-prevent
          className="panel-scroll max-h-[300px] min-h-[150px] space-y-2.5 overflow-y-auto pr-1"
        >
          {history.length === 0 && !isRunning ? (
            <div className="flex h-full min-h-[150px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D6E0CA] bg-white px-5 py-6 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF4E5] text-[#2D5512]">
                <Bot className="h-5 w-5" />
              </span>
              <p className="text-xs font-semibold text-[#1D2C11]">
                Mulai diskusi skenario lahan
              </p>
              <p className="max-w-[260px] text-[11.5px] leading-relaxed text-[#58654E]">
                Pilih topik cepat di atas atau ketik pertanyaan untuk menguji
                dampak langsung pada diorama 3D.
              </p>
            </div>
          ) : (
            history.map((entry) => {
              if (entry.role === 'user') {
                return (
                  <div key={entry.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-[#2D5512] px-3.5 py-2.5 text-xs font-medium text-white shadow-xs">
                      {entry.message}
                    </div>
                  </div>
                );
              }

              if (entry.role === 'rejected') {
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] p-3 text-xs text-[#92400E] animate-auth-fade-slide"
                  >
                    <div className="flex items-start gap-2">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-bold">Di Luar Cakupan Simulasi</p>
                        <p className="mt-0.5 leading-snug">{entry.message}</p>
                      </div>
                    </div>
                  </div>
                );
              }

              if (entry.role === 'error') {
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <p className="leading-snug">{entry.message}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={entry.id}
                  className="rounded-2xl rounded-bl-sm border border-[#E5EBE0] bg-white p-3 text-xs text-[#243419] shadow-[0_2px_10px_-2px_rgba(34,58,16,0.05)] animate-auth-fade-slide"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.cacheTier === 'l0_client' ||
                      entry.cacheTier === 'l1_exact' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F5DD] px-2 py-0.5 text-[10.5px] font-bold text-[#2D5512]">
                          <Zap className="h-3 w-3" />
                          Dari Riwayat · 0 Token
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3E6] px-2 py-0.5 text-[10.5px] font-semibold text-[#4E5B46]">
                          Skenario Diterapkan
                        </span>
                      )}

                      {entry.updatedZoneIds &&
                        entry.updatedZoneIds.length > 0 && (
                          <span className="text-[10.5px] font-medium text-[#58654E] tabular-nums">
                            ({entry.updatedZoneIds.join(', ')})
                          </span>
                        )}
                    </div>

                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleSend(entry.prompt, true)}
                      title="Jalankan ulang tanpa cache"
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#58654E] transition-colors hover:bg-[#EEF3E6] hover:text-[#2D5512] cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Ulangi</span>
                    </button>
                  </div>

                  <p className="leading-relaxed">{entry.message}</p>

                  {entry.alternativeRecommendations &&
                    entry.alternativeRecommendations.length > 0 && (
                      <div className="mt-2.5 border-t border-[#EDF1E8] pt-2">
                        <p className="mb-1.5 text-[11px] font-bold text-[#2D5512]">
                          Alternatif untuk {selectedZoneId}:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {entry.alternativeRecommendations.map((alt) => (
                            <button
                              key={alt.crop}
                              type="button"
                              onClick={() =>
                                onApplyAlternative(selectedZoneId, alt.crop)
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4D4] bg-[#F4F8EE] px-2.5 py-1 text-[11px] font-semibold text-[#1D2C11] transition-colors hover:border-[#2D5512] hover:bg-[#2D5512] hover:text-white cursor-pointer"
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor: CROP_COLORS[alt.crop],
                                }}
                              />
                              <span>{CROP_LABELS[alt.crop]}</span>
                              <span className="text-[10.5px] opacity-80 tabular-nums">
                                ({alt.suitability_score})
                              </span>
                              <ArrowLeftRight className="h-3 w-3" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              );
            })
          )}

          {isRunning && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#DCE4D4] bg-white px-3.5 py-2.5 text-xs font-medium text-[#2D5512] shadow-2xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2D5512]" />
              <span>{runningStep ?? 'Menyusun analisis skenario...'}</span>
            </div>
          )}
        </div>

        {/* Input Chat Bebas + Tombol Kirim */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputText);
          }}
          className="flex shrink-0 items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isRunning}
            placeholder={
              'Tanya skenario (mis. Ubah ' + exampleZone + ' ke Cabai)...'
            }
            className="min-w-0 flex-1 rounded-full border border-[#DCE4D4] bg-white px-4 py-2.5 text-xs text-[#1D2C11] shadow-[0_1px_4px_rgba(34,58,16,0.04)] transition-colors focus:border-[#2D5512] focus:outline-none focus:ring-2 focus:ring-[#2D5512]/20 placeholder:text-[#7E8B75]"
          />
          <button
            type="submit"
            disabled={isRunning || !inputText.trim()}
            aria-label="Kirim pesan ke Petak AI"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2D5512] text-white shadow-[0_4px_12px_-2px_rgba(34,58,16,0.22)] transition-all hover:bg-[#23430D] active:scale-[0.96] disabled:opacity-50 cursor-pointer"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
