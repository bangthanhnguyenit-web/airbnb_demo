import { useState, type ImgHTMLAttributes } from 'react';

const FALLBACK_ROOM_IMAGE =
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';

interface ImageWithFallbackProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export function ImageWithFallback({
  src,
  alt,
  fallbackSrc = FALLBACK_ROOM_IMAGE,
  className = '',
  ...rest
}: ImageWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <img
      src={!src || hasError ? fallbackSrc : src}
      alt={alt}
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
}

