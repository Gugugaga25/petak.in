import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Daftar Akun',
};

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F8F4]" />}>
      <AuthSplitLayout initialMode="register" />
    </Suspense>
  );
}