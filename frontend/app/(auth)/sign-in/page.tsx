import type { Metadata } from 'next';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Masuk',
};

export default function SignInPage() {
  return <AuthSplitLayout initialMode="login" />;
}