/** Debounce optional previews without overlapping expensive board renders. */
export function createPreviewScheduler(publish: (version: number) => Promise<void>, delay = 800) {
  let revision = 0; let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false; let running = false;
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => { void run(); }, delay); };
  const run = async () => {
    if (disposed || running) return;
    running = true; const version = revision;
    try { await publish(version); }
    catch { /* Optional preview failures never alter document acknowledgement. */ }
    finally {
      running = false;
      if (!disposed && version !== revision) arm();
    }
  };
  return {
    changed() { if (disposed) return; revision++; if (!running) arm(); },
    current(version: number) { return !disposed && version === revision; },
    dispose() { disposed = true; clearTimeout(timer); },
  };
}
