import type { Metadata } from 'next';
import SavedFarmsPage from '@/components/dashboard/SavedFarmsPage';

export const metadata: Metadata = {
  title: 'Lahan Tersimpan — Petak.in',
  description:
    'Kelola hingga 5 lahan tersimpan lengkap dengan pratinjau diorama 3D dan ringkasan kondisi spasial.',
};

export default function DashboardSavedFarmsRoute() {
  return <SavedFarmsPage />;
}
