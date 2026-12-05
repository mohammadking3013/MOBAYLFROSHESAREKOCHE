import { useState } from 'react';
import type { Product, VisualPreset } from '../types';

interface ProductVisualProps {
  product: Pick<Product, 'name' | 'brand' | 'imageUrl' | 'visualPreset'>;
  className?: string;
}

function renderHardwareSchematic(preset: VisualPreset, label: string) {
  switch (preset) {
    case 'svg-laptop':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="44" y="34" width="232" height="142" rx="10" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />
          <rect x="54" y="44" width="212" height="122" rx="4" fill="#27272A" />
          <path d="M54 166 L266 44 L266 166 Z" fill="#3F3F46" opacity="0.22" />
          <circle cx="160" cy="39" r="2" fill="#71717A" />
          <path d="M22 176 H298 L286 196 H34 L22 176 Z" fill="#D4D4D8" stroke="#A1A1AA" strokeWidth="1.5" />
          <rect x="132" y="180" width="56" height="6" rx="3" fill="#A1A1AA" />
        </svg>
      );
    case 'svg-charger':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="96" y="48" width="112" height="144" rx="14" fill="#27272A" stroke="#52525B" strokeWidth="2" />
          <rect x="116" y="68" width="44" height="16" rx="4" fill="#09090B" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="116" y="96" width="44" height="16" rx="4" fill="#09090B" stroke="#52525B" strokeWidth="1.5" />
          <rect x="116" y="124" width="44" height="16" rx="4" fill="#09090B" stroke="#52525B" strokeWidth="1.5" />
          <rect x="172" y="68" width="18" height="16" rx="3" fill="#3F3F46" />
          <rect x="64" y="96" width="32" height="10" rx="3" fill="#D4D4D8" />
          <rect x="64" y="132" width="32" height="10" rx="3" fill="#D4D4D8" />
          <text x="152" y="172" textAnchor="middle" fill="#A1A1AA" fontSize="13" fontFamily="JetBrains Mono, monospace">
            GaN 140W
          </text>
        </svg>
      );
    case 'svg-powerbank':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="92" y="34" width="136" height="172" rx="16" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />
          <rect x="110" y="54" width="100" height="58" rx="8" fill="#09090B" stroke="#27272A" strokeWidth="1.5" />
          <text x="160" y="88" textAnchor="middle" fill="#3B82F6" fontSize="22" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            100%
          </text>
          <text x="160" y="103" textAnchor="middle" fill="#71717A" fontSize="9" fontFamily="JetBrains Mono, monospace">
            145W PD 3.1
          </text>
          <rect x="118" y="148" width="34" height="10" rx="4" fill="#3F3F46" />
          <rect x="168" y="148" width="34" height="10" rx="4" fill="#3F3F46" />
        </svg>
      );
    case 'svg-ssd':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="86" y="48" width="148" height="144" rx="18" fill="#27272A" stroke="#52525B" strokeWidth="2" />
          <rect x="102" y="64" width="116" height="112" rx="10" fill="#18181B" stroke="#3F3F46" strokeWidth="1" />
          <line x1="118" y1="90" x2="202" y2="90" stroke="#3F3F46" strokeWidth="2" />
          <line x1="118" y1="106" x2="180" y2="106" stroke="#3F3F46" strokeWidth="2" />
          <rect x="142" y="186" width="36" height="10" rx="3" fill="#A1A1AA" />
          <text x="160" y="150" textAnchor="middle" fill="#E4E4E7" fontSize="14" fontFamily="JetBrains Mono, monospace">
            NVMe 2TB
          </text>
        </svg>
      );
    case 'svg-watch':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="134" y="22" width="52" height="40" rx="8" fill="#52525B" />
          <rect x="134" y="178" width="52" height="40" rx="8" fill="#52525B" />
          <rect x="106" y="54" width="108" height="132" rx="26" fill="#18181B" stroke="#71717A" strokeWidth="3" />
          <rect x="116" y="64" width="88" height="112" rx="18" fill="#09090B" />
          <circle cx="160" cy="120" r="28" fill="none" stroke="#2563EB" strokeWidth="3" />
          <circle cx="218" cy="96" r="6" fill="#71717A" />
        </svg>
      );
    case 'svg-mobile':
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full p-6" aria-label={label}>
          <rect x="108" y="24" width="104" height="192" rx="18" fill="#18181B" stroke="#52525B" strokeWidth="2.5" />
          <rect x="115" y="32" width="90" height="176" rx="12" fill="#27272A" />
          <rect x="142" y="38" width="36" height="7" rx="3.5" fill="#09090B" />
          <rect x="124" y="52" width="44" height="44" rx="10" fill="#18181B" stroke="#52525B" strokeWidth="1.5" />
          <circle cx="137" cy="65" r="7" fill="#09090B" stroke="#71717A" strokeWidth="1.5" />
          <circle cx="155" cy="74" r="7" fill="#09090B" stroke="#71717A" strokeWidth="1.5" />
          <circle cx="137" cy="83" r="7" fill="#09090B" stroke="#71717A" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#F4F4F5] ${className}`}>
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F4F5] flex items-center justify-center ${className}`}>
      {renderHardwareSchematic(product.visualPreset, product.name)}
    </div>
  );
}
