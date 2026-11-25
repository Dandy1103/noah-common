import { Injectable, signal, type Signal } from '@angular/core';

const SHOW_DELAY_MS = 200;
const MINIMUM_VISIBLE_MS = 500;
const FADE_DURATION_MS = 150;

export interface OperationLoading {
  readonly phase: Signal<'hidden' | 'visible' | 'leaving'>;
  readonly fadeDuration: string;
  run<T>(request: () => Promise<T>): Promise<T>;
}

@Injectable({ providedIn: 'root' })
export class OperationLoadingService {
  create(abort: AbortSignal): OperationLoading {
    const phase = signal<'hidden' | 'visible' | 'leaving'>('hidden');

    async function run<T>(request: () => Promise<T>): Promise<T> {
      abort.throwIfAborted();
      let shownAt: number | undefined;
      let hideTimer: number | undefined;
      let finishWait: (() => void) | undefined;
      const wait = (ms: number) => new Promise<void>((resolve) => {
        finishWait = resolve;
        hideTimer = window.setTimeout(resolve, ms);
      });
      const showTimer = window.setTimeout(() => {
        shownAt = performance.now();
        phase.set('visible');
      }, SHOW_DELAY_MS);
      const cancel = () => {
        window.clearTimeout(showTimer);
        window.clearTimeout(hideTimer);
        finishWait?.();
        phase.set('hidden');
      };
      abort.addEventListener('abort', cancel, { once: true });
      try {
        return await request();
      } finally {
        window.clearTimeout(showTimer);
        if (shownAt !== undefined && !abort.aborted) {
          const remaining = MINIMUM_VISIBLE_MS - (performance.now() - shownAt);
          if (remaining > 0) await wait(remaining);
          if (!abort.aborted && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            phase.set('leaving');
            await wait(FADE_DURATION_MS);
          }
        }
        abort.removeEventListener('abort', cancel);
        phase.set('hidden');
      }
    }

    return { phase: phase.asReadonly(), fadeDuration: `${FADE_DURATION_MS}ms`, run };
  }
}
