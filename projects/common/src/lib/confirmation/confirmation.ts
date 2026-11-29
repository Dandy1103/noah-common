import { afterNextRender, computed, ErrorHandler, inject, Injector, NgZone, signal } from '@angular/core';

// Create one controller in the injection context that owns the dialog.
export function createConfirmation<T>() {
  const injector = inject(Injector);
  const errorHandler = inject(ErrorHandler);
  const zone = inject(NgZone);
  const pending = signal<{ prompt: T; operation: () => Promise<void> } | null>(null);
  const prompt = computed(() => pending()?.prompt ?? null);
  let running = false;

  function open(prompt: T, operation: () => Promise<void>): void {
    if (running || pending()) return;
    pending.set({ prompt, operation });
  }

  function cancel(): void {
    pending.set(null);
  }

  function confirm(): void {
    const request = pending();
    if (!request) return;
    running = true;
    cancel();
    afterNextRender(() => {
      // Render callbacks run outside the zone. Re-enter it for loading and result updates.
      void zone.run(async () => {
        try {
          await request.operation();
        } catch (error) {
          errorHandler.handleError(error);
        } finally {
          running = false;
        }
      });
    }, { injector });
  }

  return { prompt, open, confirm, cancel };
}
