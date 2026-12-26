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
  SlidersHorizontal,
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
      <div className="flex shrink-0 flex-col rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] shadow-sm">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#EAEFE4] px-4 py-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#325711]" />
            <h2 className="text-sm font-bold text-[#1F241D]">
              What-If Simulator
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {canReset && (
              <button
                type="button"
                onClick={onResetSimulation}
                title="Kembalikan ke hasil Analyze & Plan awal"
                className="inline-flex items-center gap-1 rounded-full border border-[#DCE2D7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] hover:text-[#1F241D] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D6BC] bg-[#EEF4E5] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2E3629]">
              <Bot className="h-3.5 w-3.5 text-[#325711]" />
              <span>AI Patch Mode</span>
            </span>
          </div>
        </div>

        {/* Body */}
          <div className="flex flex-col gap-3 p-3.5">
            {/* Quick Prompts Dinamis */}
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    disabled={isRunning}
                    onClick={() => handleSend(qp)}
                    className="rounded-full border border-[#C8D6BC] bg-[#EEF4E5]/85 px-3 py-1.5 text-[11.5px] font-medium text-[#2C3A24] transition-all hover:border-[#325711] hover:bg-[#E2ECD5] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>

                <div
          ref={scrollRef}
                data-lenis-prevent
                className="panel-scroll max-h-[210px] min-h-[76px] space-y-2.5 overflow-y-auto pr-1"
        >
                {history.length === 0 && !isRunning ? (
                  <div className="flex h-full min-h-[76px] items-center justify-center rounded-2xl border border-dashed border-[#DCE2D7] bg-[#F4F6EF]/60 px-4 py-3 text-center text-xs leading-relaxed text-[#5F6859]">
                    Pilih Quick Prompt di atas atau ketik skenario bebas di bawah untuk menguji dampak pada 3D.
                  </div>
                ) : (
                  history.map((entry) => {
                    if (entry.role === 'user') {
                      return (
                        <div key={entry.id} className="flex justify-end">
                          <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-[#325711] px-3 py-2 text-xs font-medium text-white shadow-xs">
                            {entry.message}
                          </div>
                        </div>
                      );
                    }

                    if (entry.role === 'rejected') {
                      return (
                        <div
                          key={entry.id}
                          className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] p-2.5 text-xs text-[#92400E] animate-auth-fade-slide"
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
                          className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]"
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
                        className="rounded-2xl rounded-bl-sm border border-[#C8D6BC] bg-white p-2.5 text-xs text-[#2E3629] shadow-xs animate-auth-fade-slide"
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.cacheTier === 'l0_client' ||
                              entry.cacheTier === 'l1_exact' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F0DF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#325711]">
                                <Zap className="h-3 w-3" />
                                Dari Riwayat • 0 Token
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F6EE] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#4E5B46]">
                                Patch Diterapkan
                              </span>
                            )}

                            {entry.updatedZoneIds && entry.updatedZoneIds.length > 0 && (
                              <span className="font-mono text-[10px] text-[#5F6859]">
                                ({entry.updatedZoneIds.join(', ')})
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={isRunning}
                            onClick={() => handleSend(entry.prompt, true)}
                            title="Jalankan ulang tanpa cache"
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] hover:text-[#325711] cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Regenerate</span>
                          </button>
                        </div>

                        <p className="leading-relaxed">{entry.message}</p>

                        {entry.alternativeRecommendations &&
                          entry.alternativeRecommendations.length > 0 && (
                            <div className="mt-2 border-t border-[#EAEFE4] pt-2">
                              <p className="mb-1.5 text-[11px] font-bold text-[#325711]">
                                Rekomendasi Alternatif ({selectedZoneId}):
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {entry.alternativeRecommendations.map((alt) => (
                                  <button
                                    key={alt.crop}
                                    type="button"
                                    onClick={() =>
                                      onApplyAlternative(selectedZoneId, alt.crop)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D6BC] bg-[#F4F8EE] px-2.5 py-1 text-[11px] font-semibold text-[#1F241D] transition-colors hover:border-[#325711] hover:bg-[#325711] hover:text-white cursor-pointer"
                                  >
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: CROP_COLORS[alt.crop] }}
                                    />
                                    <span>{CROP_LABELS[alt.crop]}</span>
                                    <span className="font-mono text-[10px] opacity-80">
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
                  <div className="flex items-center gap-2 rounded-2xl border border-[#C8D6BC] bg-[#EEF4E5] px-3 py-2 text-xs font-medium text-[#2C3A24]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#325711]" />
                    <span>{runningStep ?? 'Menjalankan simulasi What-If...'}</span>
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
                  placeholder={'Tanya simulasi (mis. Ubah ' + exampleZone + ' ke Cabai)...'}
                  className="min-w-0 flex-1 rounded-full border border-[#C8D6BC] bg-[#EEF4E5]/70 px-4 py-2.5 text-xs text-[#1F241D] transition-colors focus:border-[#325711] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#325711]/25 placeholder:text-[#7A8772]"
                />
                <button
                  type="submit"
                  disabled={isRunning || !inputText.trim()}
                  aria-label="Kirim simulasi What-If"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#325711] text-white shadow-sm transition-all hover:bg-[#27460D] active:scale-[0.96] disabled:opacity-50 cursor-pointer"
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
