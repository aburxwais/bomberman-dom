// Type definitions
type EventCallback = (this: Element, event: Event) => void;

interface EventHandler {
  selector: string;
  callback: EventCallback;
}

interface EventRegistry {
  [eventName: string]: EventHandler[];
}

// Module state
const events: EventRegistry = {};
const initializedEvents = new Set<string>();

/**
 * Registers a delegated event listener
 * @param eventName - The DOM event type (e.g., 'click', 'input')
 * @param selector - The CSS selector for the target elements
 * @param callback - The event handler function
 */
export function on(eventName: string, selector: string, callback: EventCallback): void {
  if (!eventName || typeof selector !== "string" || typeof callback !== "function") {
    console.warn("Invalid event listener parameters:", { eventName, selector, callback });
    return;
  }

  if (!events[eventName]) {
    events[eventName] = [];

    document.addEventListener(eventName, (e: Event) => {
      const target = e.target as Element;
      for (const { selector, callback } of events[eventName]!) {
        const match = target?.closest(selector);
        if (match && document.contains(match)) {
          callback.call(match, e);
        }
      }
    });
  }

  // Prevent duplicate listeners
  const isDuplicate = events[eventName].some(h => h.selector === selector && h.callback === callback);
  if (!isDuplicate) {
    events[eventName].push({ selector, callback });
  }
}


/**
 * Initializes all registered events on the given root element
 * Uses event delegation for better performance with dynamic elements
 * @param root - The root element to attach listeners to
 */
export function initEvents(root: HTMLElement | Document = document): void {
  Object.entries(events).forEach(([eventName, handlers]: [string, EventHandler[]]) => {
    if (initializedEvents.has(eventName)) return;

    // Don't use passive for keyboard events that might need preventDefault
    const isKeyboardEvent = eventName === 'keydown' || eventName === 'keyup' || eventName === 'keypress';
    
    root.addEventListener(
      eventName,
      (e: Event) => {
        const target = e.target as Element;
        
        for (const { selector, callback } of handlers) {
          const matchingElement = target?.closest(selector);
          if (matchingElement && root.contains(matchingElement)) {
            try {
              callback.call(matchingElement, e);
            } catch (err) {
              console.error(`Error in ${eventName} handler for selector "${selector}":`, err);
            }
          }
        }
      },
      { passive: !isKeyboardEvent } // Don't use passive for keyboard events
    );

    initializedEvents.add(eventName);
  });
}

/**
 * Removes all listeners for a specific event or selector
 * @param eventName - Event type to clear (optional)
 * @param selector - Selector to clear for that event (optional)
 */
export function off(eventName?: string, selector?: string): void {
  if (!eventName) {
    // Clear all events
    Object.keys(events).forEach((key: string) => delete events[key]);
    initializedEvents.clear();
    return;
  }

  if (!events[eventName]) return;

  if (selector) {
    // Remove specific selector for this event
    events[eventName] = events[eventName].filter((h: EventHandler) => h.selector !== selector);
  } else {
    // Remove all handlers for this event
    delete events[eventName];
  }

  initializedEvents.delete(eventName);
}


/**
 * Registers a window event listener using the framework's event system
 * Supports options (passive/capture/once). For keyboard events, passive defaults to false.
 * Use offWindow to remove listeners.
 */
type WindowEventCallback = (event: Event) => void;

// Keep a registry so we can remove listeners later with correct options
const windowEventRegistry = new Map<string, Map<WindowEventCallback, AddEventListenerOptions>>();

export function onWindow(
  eventName: string,
  callback: WindowEventCallback,
  options?: AddEventListenerOptions
): void {
  if (!eventName || typeof callback !== "function") {
    console.warn("Invalid window event listener parameters:", { eventName, callback });
    return;
  }

  const isKeyboardEvent =
    eventName === "keydown" || eventName === "keyup" || eventName === "keypress";

  // Default passive=false for keyboard events so preventDefault() works
  const finalOptions: AddEventListenerOptions = {
    passive: options?.passive ?? !isKeyboardEvent,
    capture: options?.capture ?? false,
    once: options?.once ?? false,
    signal: options?.signal,
  };

  // Avoid duplicate registrations of the same callback for the same event
  if (!windowEventRegistry.has(eventName)) {
    windowEventRegistry.set(eventName, new Map());
  }
  const cbMap = windowEventRegistry.get(eventName)!;
  if (cbMap.has(callback)) {
    // Already registered; first remove old one, then re-add with new options
    const prev = cbMap.get(callback)!;
    window.removeEventListener(eventName, callback as EventListener, prev);
  }

  window.addEventListener(eventName, callback as EventListener, finalOptions);
  cbMap.set(callback, finalOptions);
}

/**
 * Removes window event listeners registered via onWindow.
 * - If no args: removes all window listeners registered through this module.
 * - If only eventName: removes all listeners for that event.
 * - If both: removes that specific listener.
 */
export function offWindow(eventName?: string, callback?: WindowEventCallback): void {
  // Remove everything
  if (!eventName) {
    for (const [evt, cbMap] of windowEventRegistry) {
      for (const [cb, opts] of cbMap) {
        window.removeEventListener(evt, cb as EventListener, opts);
      }
    }
    windowEventRegistry.clear();
    return;
  }

  const cbMap = windowEventRegistry.get(eventName);
  if (!cbMap) return;

  // Remove all for this event
  if (!callback) {
    for (const [cb, opts] of cbMap) {
      window.removeEventListener(eventName, cb as EventListener, opts);
    }
    windowEventRegistry.delete(eventName);
    return;
  }

  // Remove specific listener
  const opts = cbMap.get(callback);
  if (opts) {
    window.removeEventListener(eventName, callback as EventListener, opts);
    cbMap.delete(callback);
    if (cbMap.size === 0) windowEventRegistry.delete(eventName);
  }
}
