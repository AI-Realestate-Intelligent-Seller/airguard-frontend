/**
 * Decode a small window around the playhead instead of both complete films. Frames are kept as
 * bitmaps, decoded off the main thread, so drawing one never waits for a decode.
 */
export function filmFrames(count: number, url: (i: number) => string, invalidate: () => void) {
  const images: (ImageBitmap | null)[] = Array(count).fill(null);
  const pending = new Set<number>();
  const failed = new Set<number>();
  let queue: number[] = [];
  let center = -1;
  let direction = 1;
  let disposed = false;

  /** Forget a frame and free its pixels now, rather than whenever it is collected. */
  function drop(i: number) {
    images[i]?.close();
    images[i] = null;
  }

  function pump() {
    while (!disposed && pending.size < 3 && queue.length) {
      const i = queue.shift()!;
      if (images[i] || pending.has(i) || failed.has(i)) continue;
      pending.add(i);
      fetch(url(i)).then((r) => {
        if (!r.ok) throw new Error(`Film frame ${i}: ${r.status}`);
        return r.blob();
      }).then((blob) => createImageBitmap(blob)).then((image) => {
        if (disposed || center < 0 || Math.abs(center - i) > 16) return image.close();
        images[i] = image;
        if (Math.abs(center - i) <= 1 || !images[center]) invalidate();
      }).catch(() => failed.add(i)).finally(() => {
        pending.delete(i);
        pump();
      });
    }
  }

  function seek(pos: number, still: boolean) {
    const index = Math.max(0, Math.min(count - 1, Math.floor(pos)));
    if (index === center) return;
    direction = index < center ? -1 : 1;
    center = index;
    queue = [center];
    if (!still) {
      for (let n = 1; n <= 12; n++) {
        queue.push(center + direction * n);
        if (n <= 4) queue.push(center - direction * n);
      }
      queue = queue.filter(i => i >= 0 && i < count);
    }
    for (let i = 0; i < count; i++) {
      if (Math.abs(i - center) > 16) drop(i);
    }
    pump();
  }

  function nearest(i: number) {
    for (let distance = 0; distance <= 16; distance++) {
      const img = images[i - distance] ?? images[i + distance];
      if (img) return img;
    }
    return null;
  }

  return {
    images, seek, nearest,
    clear() {
      center = -1;
      queue = [];
      images.forEach((_, i) => drop(i));
      failed.clear();
    },
    dispose() {
      disposed = true;
      queue = [];
      images.forEach((_, i) => drop(i));
    },
  };
}
