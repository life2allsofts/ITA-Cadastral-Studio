import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom vector brand mark for ITA-Cadastral-Studio.
 * Combines a survey neatline graticule, Ghana cadastral parcel polygon,
 * corner beacon rings, and a precision theodolite/north reticle.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 28, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="itaStudioFrameGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="14"
        fill="#0b1120"
        stroke="url(#itaStudioFrameGrad)"
        strokeWidth="2.75"
      />
      {/* Survey Grid Neatlines */}
      <path
        d="M16 14V50M48 14V50M14 18H50M14 46H50"
        stroke="#334155"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Closed Parcel Polygon */}
      <polygon
        points="21,39 27,21 44,25 40,42"
        fill="#f59e0b"
        fillOpacity="0.16"
        stroke="#fbbf24"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      {/* Corner Beacons */}
      <circle cx="21" cy="39" r="2.7" fill="#0b1120" stroke="#ec4899" strokeWidth="2" />
      <circle cx="27" cy="21" r="2.7" fill="#0b1120" stroke="#ec4899" strokeWidth="2" />
      <circle cx="44" cy="25" r="2.7" fill="#0b1120" stroke="#ec4899" strokeWidth="2" />
      <circle cx="40" cy="42" r="2.7" fill="#0b1120" stroke="#ec4899" strokeWidth="2" />
      {/* True North Finial & Center Reticle */}
      <path d="M32 10L34.7 16.5H29.3L32 10Z" fill="#22d3ee" />
      <circle cx="32" cy="32" r="3.2" stroke="#22d3ee" strokeWidth="1.75" />
      <path
        d="M32 26.5V37.5M26.5 32H37.5"
        stroke="#22d3ee"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};
