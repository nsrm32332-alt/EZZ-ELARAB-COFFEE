import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface CoffeeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function CoffeeImage({ src, alt, className = '' }: CoffeeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#2B1712] via-[#1A100D] to-[#2B1712] text-[#C49A52] p-4 ${className}`}
        aria-label={alt}
      >
        <Coffee className="w-8 h-8 opacity-80 mb-2" />
        <span className="text-xs text-[#F2E7D5]/80 text-center line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
