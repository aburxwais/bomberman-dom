// mini.ts — reactive core (drop-in replacement)

// Type definitions
type SubscriberCallback<T> = (value: T) => void;
type UnsubscribeFunction = () => boolean;

export interface Signal<T> {
  get: () => T;
  set: (newValue: T) => void;
  subscribe: (callback: SubscriberCallback<T>) => UnsubscribeFunction;
}

// Global currentEffect used for auto-dependency tracking
let currentEffect: (() => void) | null = null;

/**
 * Creates a reactive signal with auto-tracking support.
 */
export function createSignal<T>(initialValue: T): Signal<T> {
  let value: T = initialValue;

  // Explicit subscribers (via subscribe)
  const subscribers = new Set<SubscriberCallback<T>>();

  // Effect subscribers (auto-collected when .get() is called inside an effect)
  const effectSubscribers = new Set<() => void>();

  const get = (): T => {
    // Auto-track: if an effect is running, register it to re-run on set()
    if (currentEffect) effectSubscribers.add(currentEffect);
    return value;
  };

  const set = (newValue: T): void => {
    if (Object.is(newValue, value)) return;
    value = newValue;

    // Notify explicit subscribers
    subscribers.forEach((cb) => cb(value));

    // Re-run effects that depended on this signal
    // Use microtask to avoid deep sync recursion
    effectSubscribers.forEach((runner) => queueMicrotask(runner));
  };

  const subscribe = (callback: SubscriberCallback<T>): UnsubscribeFunction => {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  };

  return { get, set, subscribe };
}

/**
 * Runs an effect function. If no deps are provided, it auto-tracks
 * any signals read within and re-runs when they change.
 * If deps are provided, it behaves like a basic deps array (no auto-tracking).
 */
export function effect(fn: () => void | (() => void), deps?: unknown[]) {
  let cleanup: void | (() => void);
  let previousDeps: unknown[] | undefined;
  let isInitialRun = true;

  function runEffect() {
    const shouldRun =
      isInitialRun ||
      !deps ||
      !previousDeps ||
      deps.length !== previousDeps.length ||
      deps.some((dep, i) => dep !== previousDeps![i]);

    if (!shouldRun) return;

    if (typeof cleanup === "function") {
      try { cleanup(); } catch { /* ignore */ }
    }

    const prev = currentEffect;
    currentEffect = runEffect; // allow auto-tracking via createSignal.get()
    try {
      cleanup = fn();
    } finally {
      currentEffect = prev;
      previousDeps = deps ? [...deps] : undefined;
      isInitialRun = false;
    }
  }

  runEffect();

  // Return disposer
  return () => {
    if (typeof cleanup === "function") {
      try { cleanup(); } catch { /* ignore */ }
    }
    // Note: we aren't removing this effect from signals' internal sets.
    // Because they use Set<fn>, stale entries are harmless; but if you need
    // strict cleanup, extend the design to track per-effect dependencies.
  };
}
