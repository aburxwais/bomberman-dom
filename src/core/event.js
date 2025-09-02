// Module state
const events = {};
const initializedEvents = new Set();
/**
 * Registers a delegated event listener
 * @param eventName - The DOM event type (e.g., 'click', 'input')
 * @param selector - The CSS selector for the target elements
 * @param callback - The event handler function
 */
export function on(eventName, selector, callback) {
    if (!eventName || typeof selector !== "string" || typeof callback !== "function") {
        console.warn("Invalid event listener parameters:", { eventName, selector, callback });
        return;
    }
    if (!events[eventName]) {
        events[eventName] = [];
        document.addEventListener(eventName, (e) => {
            const target = e.target;
            for (const { selector, callback } of events[eventName]) {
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
export function initEvents(root = document) {
    Object.entries(events).forEach(([eventName, handlers]) => {
        if (initializedEvents.has(eventName))
            return;
        root.addEventListener(eventName, (e) => {
            const target = e.target;
            for (const { selector, callback } of handlers) {
                const matchingElement = target?.closest(selector);
                if (matchingElement && root.contains(matchingElement)) {
                    try {
                        callback.call(matchingElement, e);
                    }
                    catch (err) {
                        console.error(`Error in ${eventName} handler for selector "${selector}":`, err);
                    }
                }
            }
        }, { passive: true } // Improves scroll/touch performance
        );
        initializedEvents.add(eventName);
    });
}
/**
 * Removes all listeners for a specific event or selector
 * @param eventName - Event type to clear (optional)
 * @param selector - Selector to clear for that event (optional)
 */
export function off(eventName, selector) {
    if (!eventName) {
        // Clear all events
        Object.keys(events).forEach((key) => delete events[key]);
        initializedEvents.clear();
        return;
    }
    if (!events[eventName])
        return;
    if (selector) {
        // Remove specific selector for this event
        events[eventName] = events[eventName].filter((h) => h.selector !== selector);
    }
    else {
        // Remove all handlers for this event
        delete events[eventName];
    }
    initializedEvents.delete(eventName);
}
