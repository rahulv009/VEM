import { useState } from 'react';
import { getInitials } from '../theme/brand';

// The event logo; falls back to initials on the brand colour when no logo is set
// (or when the logo link fails to load).
export function BrandMark({ eventConfig, size = 40, className = '' }) {
  const logoUrl = eventConfig?.logoUrl || '';
  const [failedUrl, setFailedUrl] = useState('');
  const name = eventConfig?.name || 'Event';
  const style = { height: size, minWidth: size };

  if (logoUrl && failedUrl !== logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        style={{ ...style, maxWidth: size * 3.2 }}
        className={`object-contain shrink-0 ${className}`}
        onError={() => setFailedUrl(logoUrl)}
        draggable={false}
      />
    );
  }

  return (
    <span
      style={{ ...style, width: size, fontSize: Math.round(size * 0.38) }}
      className={`brand-bg inline-flex items-center justify-center rounded-xl font-bold shrink-0 ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
