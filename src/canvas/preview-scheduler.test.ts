import { afterEach, expect, it, vi } from 'vitest';
import { createPreviewScheduler } from './preview-scheduler';
afterEach(() => vi.useRealTimers());
it('coalesces edits while a slow render is in flight and then publishes only the latest version', async () => {
  vi.useFakeTimers(); let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  const publish = vi.fn<(version: number) => Promise<void>>().mockImplementationOnce(() => held).mockResolvedValue(undefined);
  const scheduler = createPreviewScheduler(publish);
  scheduler.changed(); await vi.advanceTimersByTimeAsync(800); expect(publish.mock.calls).toEqual([[1]]);
  scheduler.changed(); await vi.advanceTimersByTimeAsync(800); scheduler.changed(); await vi.advanceTimersByTimeAsync(800);
  expect(publish.mock.calls).toEqual([[1]]); expect(scheduler.current(1)).toBe(false);
  release(); await vi.advanceTimersByTimeAsync(800); expect(publish.mock.calls).toEqual([[1], [3]]); expect(scheduler.current(3)).toBe(true);
  scheduler.dispose();
});
it('never publishes or resurrects work after disposal during a render', async () => {
  vi.useFakeTimers(); let release!: () => void; const held = new Promise<void>(resolve => { release = resolve; });
  const publish = vi.fn().mockReturnValue(held); const scheduler = createPreviewScheduler(publish);
  scheduler.changed(); await vi.advanceTimersByTimeAsync(800); scheduler.changed(); scheduler.dispose(); release();
  await vi.advanceTimersByTimeAsync(2000); expect(publish).toHaveBeenCalledTimes(1); expect(scheduler.current(1)).toBe(false);
});
