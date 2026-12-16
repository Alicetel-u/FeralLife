import {existsSync} from 'node:fs';
import {join} from 'node:path';

// Pixel-identical copies of frequently displayed artwork. Keep the source
// PNGs for editing and an automatic fallback in incomplete local checkouts.
export const COMPACT_ART = {
  'assets/apartments.png': 'assets/apartments.compact.webp',
  'assets/events/busts/sister-happy.png': 'assets/events/busts/sister-happy.compact.webp',
  'assets/events/luna-cel/hostess-happy.png': 'assets/events/luna-cel/hostess-happy.compact.webp',
  'assets/events/moku-cel/cat-tired.png': 'assets/events/moku-cel/cat-tired.compact.webp',
  'assets/events/moku-cel/cat-neutral.png': 'assets/events/moku-cel/cat-neutral.compact.webp',
  'assets/rooms/cat/interior-illustrated-v1.png': 'assets/rooms/cat/interior-illustrated-v1.compact.webp',
  'assets/events/luna-cel/hostess-neutral.png': 'assets/events/luna-cel/hostess-neutral.compact.webp',
  'assets/events/luna-cel/hostess-surprised.png': 'assets/events/luna-cel/hostess-surprised.compact.webp',
};

export function compactArtFor(root) {
  const variants=new Map(Object.entries(COMPACT_ART).filter(([,variant])=>existsSync(join(root,variant))));
  return source=>source.replace(/assets\/[\w\-./]+\.png\b/g,path=>variants.get(path)||path);
}
