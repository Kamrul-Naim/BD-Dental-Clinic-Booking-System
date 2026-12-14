import { useState } from 'react';
import type { SiteImage } from '../../config/images';

interface Props {
  image: SiteImage;
  sizes: string;
  className?: string;
  priority?: boolean;
}

/**
 * A photograph in a fixed frame. The frame keeps its shape and a calm
 * pale-blue ground if the file fails to load, so the layout never breaks.
 */
export function Photo({ image, sizes, className, priority = false }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`photo ${className ?? ''}`} data-failed={failed || undefined}>
      {!failed && (
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={sizes}
          width={image.width}
          height={image.height}
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          style={image.position ? { objectPosition: image.position } : undefined}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
