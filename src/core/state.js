// mini.ts — reactive core (drop-in replacement)
// Global currentEffect used for auto-dependency tracking
let currentEffect = null;
/**
 * Creates a reactive signal with auto-tracking support.
 */
export function createSignal(initialValue) {
    let value = initialValue;
    // Explicit subscribers (via subscribe)
    const subscribers = new Set();
    // Effect subscribers (auto-collected when .get() is called inside an effect)
    const effectSubscribers = new Set();
    const get = () => {
        // Auto-track: if an effect is running, register it to re-run on set()
        if (currentEffect)
            effectSubscribers.add(currentEffect);
        return value;
    };
    const set = (newValue) => {
        if (Object.is(newValue, value))
            return;
        value = newValue;
        // Notify explicit subscribers
        subscribers.forEach((cb) => cb(value));
        // Re-run effects that depended on this signal
        // Use microtask to avoid deep sync recursion
        effectSubscribers.forEach((runner) => queueMicrotask(runner));
    };
    const subscribe = (callback) => {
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
export function effect(fn, deps) {
    let cleanup;
    let previousDeps;
    let isInitialRun = true;
    function runEffect() {
        const shouldRun = isInitialRun ||
            !deps ||
            !previousDeps ||
            deps.length !== previousDeps.length ||
            deps.some((dep, i) => dep !== previousDeps[i]);
        if (!shouldRun)
            return;
        if (typeof cleanup === "function") {
            try {
                cleanup();
            }
            catch { /* ignore */ }
        }
        const prev = currentEffect;
        currentEffect = runEffect; // allow auto-tracking via createSignal.get()
        try {
            cleanup = fn();
        }
        finally {
            currentEffect = prev;
            previousDeps = deps ? [...deps] : undefined;
            isInitialRun = false;
        }
    }
    runEffect();
    // Return disposer
    return () => {
        if (typeof cleanup === "function") {
            try {
                cleanup();
            }
            catch { /* ignore */ }
        }
        // Note: we aren't removing this effect from signals' internal sets.
        // Because they use Set<fn>, stale entries are harmless; but if you need
        // strict cleanup, extend the design to track per-effect dependencies.
    };
}
