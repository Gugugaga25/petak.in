'use client';

import React from 'react';
import type { CropType } from '@/types/scene';

interface CropBadgeIconProps {
  crop: CropType;
  className?: string;
}

/**
 * Ilustrasi SVG kustom untuk 4 komoditas utama Petak.in (Padi, Jagung, Tomat, Cabai Rawit)
 * serta ikon netral untuk lahan kosong/bero.
 */
export default function CropBadgeIcon({
  crop,
  className = 'h-12 w-12',
}: CropBadgeIconProps) {
  if (crop === 'jagung') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Ikon Jagung"
      >
        {/* Soft highlight backing */}
        <circle cx="32" cy="34" r="24" fill="#F2F7E7" />
        {/* Back leaves */}
        <path
          d="M27 52C17 48 11 36 12 24C21 26 26 35 28 45L27 52Z"
          fill="#558B2F"
        />
        <path
          d="M37 52C47 48 53 36 52 24C43 26 38 35 36 45L37 52Z"
          fill="#4A7C27"
        />
        {/* Corn cob */}
        <ellipse cx="32" cy="27" rx="10" ry="18" fill="#F4C430" />
        <ellipse cx="29.5" cy="26" rx="5.5" ry="14" fill="#FBD85D" opacity="0.7" />
        {/* Kernel grid lines */}
        <g stroke="#D99B16" strokeWidth="1.2" opacity="0.72">
          <path d="M23.5 19H40.5" />
          <path d="M22.2 24H41.8" />
          <path d="M22.2 29H41.8" />
          <path d="M23.2 34H40.8" />
          <path d="M27 11.5V41" />
          <path d="M32 9.5V44" />
          <path d="M37 11.5V41" />
        </g>
        {/* Front wrapping husks */}
        <path
          d="M32 54C24 49 20 39 20 30C25 32 29 39 32 48C35 39 39 32 44 30C44 39 40 49 32 54Z"
          fill="#6FA83B"
        />
        <path
          d="M32 54C28 50 26 43 26 36C29 39 31 44 32 50C33 44 35 39 38 36C38 43 36 50 32 54Z"
          fill="#8BC34A"
        />
        {/* Stem */}
        <rect x="29.5" y="51" width="5" height="6" rx="2.5" fill="#4A7C27" />
      </svg>
    );
  }

  if (crop === 'tomat') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Ikon Tomat"
      >
        <circle cx="32" cy="34" r="24" fill="#FDF1EC" />
        {/* Tomato body */}
        <path
          d="M32 19C20.5 19 12 26.8 12 37.2C12 47.4 20.6 54 32 54C43.4 54 52 47.4 52 37.2C52 26.8 43.5 19 32 19Z"
          fill="#E53935"
        />
        {/* Volume shade */}
        <path
          d="M32 20C21.5 20 14 26.8 14 36.2C14 45 21 51.5 31 52C22 49 18 42.5 18 35.5C18 27 24 21.5 32 20Z"
          fill="#EF5350"
          opacity="0.8"
        />
        {/* Specular highlight */}
        <ellipse
          cx="23"
          cy="30"
          rx="4.2"
          ry="7"
          transform="rotate(24 23 30)"
          fill="#FFCDD2"
          opacity="0.65"
        />
        {/* Calyx leaves */}
        <path
          d="M32 22L27 17L20 20L25 23L19 28L28 26L32 30L36 26L45 28L39 23L44 20L37 17L32 22Z"
          fill="#3E7B1F"
        />
        {/* Stem */}
        <path
          d="M32 21C32 16 34 12.5 37 11"
          stroke="#2E5F16"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (crop === 'cabai_rawit') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Ikon Cabai Rawit"
      >
        <circle cx="32" cy="34" r="24" fill="#FEF2EE" />
        {/* Stem */}
        <path
          d="M42 13C44 16 44.5 19.5 43.5 22.5"
          stroke="#3E7B1F"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Chili body */}
        <path
          d="M41.5 20.5C36 19.5 31 24 26.5 31C22 38 18 44 12 49.5C11 50.4 11.7 52 13.1 51.8C22.5 50.6 32.5 45.8 39.5 37.8C45.2 31.3 48.2 25 46.2 21.8C45.2 20.3 43.4 20.8 41.5 20.5Z"
          fill="#D32F2F"
        />
        {/* Highlight curve */}
        <path
          d="M39.5 23.8C34.5 25.2 30.2 30.5 26 36.8C23.5 40.5 20.8 43.6 18 46.2"
          stroke="#FF8A80"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Calyx cap */}
        <path
          d="M37.5 19.5C40.5 17.5 45.5 18 48 21.2L44.5 25C42 23.5 39.5 23.2 37.5 24.5V19.5Z"
          fill="#4A8B2C"
        />
      </svg>
    );
  }

  if (crop === 'padi') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Ikon Padi"
      >
        <circle cx="32" cy="34" r="24" fill="#F2F7E7" />
        {/* Main arching stalk */}
        <path
          d="M28 54C28 40 31 27 40 14"
          stroke="#658E22"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M25 54C20 43 17 34 14 26"
          stroke="#7CA432"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Rice grains along stalk */}
        <g fill="#E5B92C" stroke="#C49212" strokeWidth="0.9">
          <ellipse cx="40.5" cy="14" rx="3" ry="5.5" transform="rotate(28 40.5 14)" />
          <ellipse cx="34.5" cy="19" rx="3" ry="5.5" transform="rotate(-18 34.5 19)" />
          <ellipse cx="42.5" cy="22" rx="3" ry="5.5" transform="rotate(42 42.5 22)" />
          <ellipse cx="31.5" cy="26.5" rx="3" ry="5.5" transform="rotate(-22 31.5 26.5)" />
          <ellipse cx="39.5" cy="30" rx="3" ry="5.5" transform="rotate(36 39.5 30)" />
          <ellipse cx="29.5" cy="34.5" rx="3" ry="5.5" transform="rotate(-24 29.5 34.5)" />
          <ellipse cx="37" cy="37.5" rx="3" ry="5.5" transform="rotate(34 37 37.5)" />
        </g>
        {/* Secondary leaf */}
        <path
          d="M27.5 50C35 45 43 44 49 46C42 50 35 51.5 27.5 50Z"
          fill="#6FA83B"
        />
      </svg>
    );
  }

  // Kosong / Bero
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Ikon Lahan Kosong"
    >
      <circle cx="32" cy="32" r="24" fill="#EFF2EA" />
      <path
        d="M16 40C22 34 28 32 34 34C40 36 44 35 48 31"
        stroke="#8C9984"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M18 46C24 42 30 41 36 42.5C41 43.8 44 43 47 40"
        stroke="#B0B9A8"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="22" r="5" fill="#C4CEBC" />
    </svg>
  );
}
