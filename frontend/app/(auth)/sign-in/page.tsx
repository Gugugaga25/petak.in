import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Masuk',
};

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8F8F4]" />}>
      <AuthSplitLayout initialMode="login" />
    </Suspense>
  );
}