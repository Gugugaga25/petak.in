'use client';

import React, { Suspense, useEffect } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import { usePathname } from 'next/navigation';
import 'lenis/dist/lenis.css';

function LenisRouteReset() {
  const pathname = usePathname();
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    if (window.location.hash) return;
    lenis.scrollTo(0, { immediate: true });
  }, [pathname, lenis]);

  return null;
}

export default function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.085,
        duration: 1.15,
        smoothWheel: true,
        anchors: { offset: -24, duration: 1.15 },
        allowNestedScroll: 'smooth',
        autoRaf: true,
        stopInertiaOnNavigate: true,
        respectReducedMotion: true,
      }}
    >
      <Suspense fallback={null}>
        <LenisRouteReset />
      </Suspense>
      {children}
    </ReactLenis>
  );
}
