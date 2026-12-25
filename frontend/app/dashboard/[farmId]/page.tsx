'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useFarmStore } from '@/store/useFarmStore';
import FarmWorkspaceStage2 from '@/components/dashboard/FarmWorkspaceStage2';

function FarmWorkspaceRouteContent() {
  const params = useParams<{ farmId: string }>();
  const farms = useFarmStore((s) => s.farms);
  const farm = farms.find((f) => f.id === params.farmId) ?? farms[0];

  if (!farm) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F8F4] text-sm text-[#4E5B46]">
        Lahan tidak ditemukan.
      </div>
    );
  }

  return <FarmWorkspaceStage2 farm={farm} />;
}

export default function FarmWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#DCE9C0]/55 text-[#4E5B46]">
          <Loader2 className="h-7 w-7 animate-spin text-[#325711]" />
          <p className="text-xs font-medium">Memuat ruang kerja 3D...</p>
        </div>
      }
    >
      <FarmWorkspaceRouteContent />
    </Suspense>
  );
}
