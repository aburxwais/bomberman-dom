/** Normalize anything renderable to a Node */
function toNode(v) {
    if (v == null)
        return document.createTextNode("");
    if (v instanceof Node)
        return v;
    return document.createTextNode(String(v));
}
/**
 * Render into a container (replaces its children).
 * If given a function, it will be called to obtain the renderable.
 */
export function render(element, container, opts) {
    // optional scroll preservation (useful for scrollable roots)
    const prevTop = opts?.preserveScroll ? container.scrollTop : 0;
    const prevLeft = opts?.preserveScroll ? container.scrollLeft : 0;
    const out = typeof element === "function" ? element() : element;
    const node = toNode(out);
    // If it's a DocumentFragment, move its children in; else replace with node.
    if (node instanceof DocumentFragment) {
        container.replaceChildren(...Array.from(node.childNodes));
    }
    else {
        container.replaceChildren(node);
    }
    if (opts?.preserveScroll) {
        container.scrollTop = prevTop;
        container.scrollLeft = prevLeft;
    }
}
export function createRoot(containerOrSelector) {
    const el = typeof containerOrSelector === "string"
        ? (document.querySelector(containerOrSelector) ?? null)
        : containerOrSelector;
    if (!el) {
        throw new Error(`createRoot: container not found (${typeof containerOrSelector === "string" ? containerOrSelector : "HTMLElement"})`);
    }
    let mounted = false;
    return {
        render(element, opts) {
            mounted = true;
            render(element, el, opts);
        },
        unmount() {
            if (!mounted)
                return;
            el.replaceChildren();
            mounted = false;
        },
        container: el,
    };
}
