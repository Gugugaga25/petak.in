import type { Metadata } from 'next';
import FarmSetupStage1 from '@/components/dashboard/FarmSetupStage1';

export const metadata: Metadata = {
  title: 'Setup & Batas Lahan',
};

export default function DashboardPage() {
  return <FarmSetupStage1 />;
}
