import { Injectable, signal, type Signal } from '@angular/core';

const SHOW_DELAY_MS = 200;
const MINIMUM_VISIBLE_MS = 500;
const FADE_DURATION_MS = 150;

export interface OperationLoading {
  readonly phase: Signal<'hidden' | 'visible' | 'leaving'>;
  readonly fadeDuration: string;
  run<T>(operation: () => Promise<T>): Promise<T>;
}

@Injectable({ providedIn: 'root' })
export class OperationLoadingService {
  private readonly phaseState = signal<'hidden' | 'visible' | 'leaving'>('hidden');
  private activeTasks = 0;
  private shownAt: number | undefined;
  private showTimer: number | undefined;
  private generation = 0;

  readonly phase = this.phaseState.asReadonly();
  readonly fadeDuration = `${FADE_DURATION_MS}ms`;

  create(abort: AbortSignal): OperationLoading {
    return {
      phase: this.phase,
      fadeDuration: this.fadeDuration,
      run: <T>(operation: () => Promise<T>) => this.run(operation, abort),
    };
  }

  async run<T>(operation: () => Promise<T>, abort?: AbortSignal): Promise<T> {
    abort?.throwIfAborted();
    this.beginTask();

    let finishTask: Promise<void> | undefined;
    const finish = (): Promise<void> => {
      finishTask ??= this.endTask();
      return finishTask;
    };
    const onAbort = () => { void finish(); };
    abort?.addEventListener('abort', onAbort, { once: true });

    try {
      return await operation();
    } finally {
      abort?.removeEventListener('abort', onAbort);
      await finish();
    }
  }

  private beginTask(): void {
    const wasIdle = this.activeTasks === 0;
    this.activeTasks += 1;
    if (!wasIdle) return;

    this.generation += 1;
    if (this.showTimer !== undefined) {
      window.clearTimeout(this.showTimer);
      this.showTimer = undefined;
    }

    if (this.phaseState() === 'leaving') {
      this.phaseState.set('visible');
      this.shownAt = performance.now();
      return;
    }
    if (this.phaseState() === 'visible') return;

    const generation = this.generation;
    this.showTimer = window.setTimeout(() => {
      this.showTimer = undefined;
      if (this.activeTasks === 0 || generation !== this.generation) return;
      this.shownAt = performance.now();
      this.phaseState.set('visible');
    }, SHOW_DELAY_MS);
  }

  private async endTask(): Promise<void> {
    this.activeTasks = Math.max(0, this.activeTasks - 1);
    if (this.activeTasks > 0) return;

    if (this.showTimer !== undefined) {
      window.clearTimeout(this.showTimer);
      this.showTimer = undefined;
      return;
    }
    if (this.phaseState() === 'hidden') return;

    const generation = ++this.generation;
    const remaining = this.shownAt === undefined
      ? 0
      : MINIMUM_VISIBLE_MS - (performance.now() - this.shownAt);
    if (remaining > 0) await wait(remaining);
    if (generation !== this.generation || this.activeTasks > 0) return;

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.phaseState.set('leaving');
      await wait(FADE_DURATION_MS);
    }
    if (generation !== this.generation || this.activeTasks > 0) return;

    this.phaseState.set('hidden');
    this.shownAt = undefined;
  }
}

function wait(durationMs: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, durationMs));
}
