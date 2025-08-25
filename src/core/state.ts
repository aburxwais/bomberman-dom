// Type definitions
type SubscriberCallback<T> = (value: T) => void;
type UnsubscribeFunction = () => boolean;

interface Signal<T> {
  get: () => T;
  set: (newValue: T) => void;
  subscribe: (callback: SubscriberCallback<T>) => UnsubscribeFunction;
}

/**
 * Creates a reactive signal with a getter, setter, and subscribe method.
 * @param initialValue - The initial value of the signal.
 * @returns An object with `get`, `set`, and `subscribe` methods.
 */
export function createSignal<T>(initialValue: T): Signal<T> {
  let value: T = initialValue;
  const subscribers = new Set<SubscriberCallback<T>>();

  const get = (): T => value;

  const set = (newValue: T): void => {
    if (newValue !== value) {
      value = newValue;
      subscribers.forEach((cb: SubscriberCallback<T>) => cb(value));
    }
  };

  /**
   * Subscribe to changes of this signal.
   * @param callback - The function to call when the signal changes.
   * @returns An unsubscribe function to remove the callback.
   */
  const subscribe = (callback: SubscriberCallback<T>): UnsubscribeFunction => {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  };

  return { get, set, subscribe };
}