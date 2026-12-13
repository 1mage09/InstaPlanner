import { CircleDashed, Film, Image as ImageIcon, Layers } from 'lucide-react';
import type { PostFormat } from '../types';

export function FormatIcon({ format, className = 'w-4 h-4' }: { format: PostFormat; className?: string }) {
  switch (format) {
    case 'Reel':
      return <Film className={className} aria-hidden="true" />;
    case 'Carousel':
      return <Layers className={className} aria-hidden="true" />;
    case 'Story':
      return <CircleDashed className={className} aria-hidden="true" />;
    case 'Image':
    default:
      return <ImageIcon className={className} aria-hidden="true" />;
  }
}
