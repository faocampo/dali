import { useEffect, useState } from 'react';
import { diagramEnvelope } from './catalog';
import { templatePreview } from '../templates/preview';

type Preview = { status: 'ready'; url: string } | { status: 'error'; url?: undefined };
// One isolated native editor at a time. Drain its exports before returning canvas focus.
let queue: Promise<void> = Promise.resolve();
export const finishDiagramPreviews = () => queue;

export function useDiagramPreviews(ids: string[], enabled: boolean) {
  const [previews, setPreviews] = useState<Record<string, Preview>>({});
  const [retry, setRetry] = useState(0);
  const [cache] = useState(() => new Map<string, Preview>());
  const key = ids.join(' ');
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const render = async () => {
      for (const id of key.split(' ').filter(Boolean)) {
        if (!active) return;
        if (cache.has(id)) continue;
        queue = queue.then(async () => {
          if (!active || cache.has(id)) return;
          let result: Preview;
          try {
            const definition = diagramEnvelope(id);
            if (!definition) throw new Error('Definition unavailable');
            const preview = await templatePreview(definition);
            if (!preview.thumbnail || !active) throw new Error('Preview unavailable');
            result = { status: 'ready', url: URL.createObjectURL(preview.thumbnail) };
          } catch { result = { status: 'error' }; }
          if (active) {
            cache.set(id, result);
            setPreviews(Object.fromEntries(cache));
          }
        });
        await queue;
      }
    };
    void render();
    return () => { active = false; };
  }, [key, enabled, retry, cache]);
  useEffect(() => () => {
    for (const preview of cache.values()) if (preview.status === 'ready') URL.revokeObjectURL(preview.url);
    cache.clear();
  }, [cache]);
  return { previews, retryPreview(id: string) { cache.delete(id); setPreviews(Object.fromEntries(cache)); setRetry(value => value + 1); } };
}
