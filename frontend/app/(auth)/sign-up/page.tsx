import type { Metadata } from 'next';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Daftar Akun',
};

export default function SignUpPage() {
  return <AuthSplitLayout initialMode="register" />;
}