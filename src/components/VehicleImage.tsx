import { useState } from 'react';
import { CarFront } from 'lucide-react';

interface VehicleImageProps {
  slotId: string;
  src: string;
  alt: string;
  fit?: 'cover' | 'contain';
  className?: string;
}

export function VehicleImage({
  slotId,
  src,
  alt,
  fit = 'cover',
  className = '',
}: VehicleImageProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden bg-slate-100 ${className}`}
    >
      {!hasError ? (
        <img
          id={slotId}
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`h-full w-full ${
            fit === 'contain' ? 'object-contain p-2' : 'object-cover'
          } transition-transform duration-300 ease-out`}
        />
      ) : (
        <div
          id={slotId}
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 p-6 text-center text-slate-600"
        >
          <CarFront className="h-10 w-10 text-[#D32F2F]" aria-hidden="true" />
          <span className="font-display text-sm font-semibold tracking-wider uppercase text-slate-800">
            {alt}
          </span>
          <span className="font-mono text-xs text-slate-500">#{slotId}</span>
        </div>
      )}
    </div>
  );
}
