export type Renderable = Node | string | number | null | undefined;

/** Normalize anything renderable to a Node */
function toNode(v: Renderable): Node {
  if (v == null) return document.createTextNode("");
  if (v instanceof Node) return v;
  return document.createTextNode(String(v));
}

export type RenderOptions = {
  /** Preserve scrollTop/scrollLeft on the container during replacement */
  preserveScroll?: boolean;
};

/**
 * Render into a container (replaces its children).
 * If given a function, it will be called to obtain the renderable.
 */
export function render(
  element: Renderable | (() => Renderable),
  container: HTMLElement,
  opts?: RenderOptions
): void {
  // optional scroll preservation (useful for scrollable roots)
  const prevTop = opts?.preserveScroll ? container.scrollTop : 0;
  const prevLeft = opts?.preserveScroll ? container.scrollLeft : 0;

  const out = typeof element === "function" ? element() : element;
  const node = toNode(out);

  // If it's a DocumentFragment, move its children in; else replace with node.
  if (node instanceof DocumentFragment) {
    container.replaceChildren(...Array.from(node.childNodes));
  } else {
    container.replaceChildren(node);
  }

  if (opts?.preserveScroll) {
    container.scrollTop = prevTop;
    container.scrollLeft = prevLeft;
  }
}

/** Public root handle, similar to React 18's createRoot */
export type Root = {
  /** Render (or re-render) content into this root */
  render(element: Renderable | (() => Renderable), opts?: RenderOptions): void;
  /** Clear the container and mark as unmounted */
  unmount(): void;
  /** The container element */
  container: HTMLElement;
};

/** Overloads: createRoot accepts an HTMLElement or a selector string */
export function createRoot(container: HTMLElement): Root;
export function createRoot(selector: string): Root;
export function createRoot(containerOrSelector: HTMLElement | string): Root {
  const el =
    typeof containerOrSelector === "string"
      ? (document.querySelector<HTMLElement>(containerOrSelector) ?? null)
      : containerOrSelector;

  if (!el) {
    throw new Error(
      `createRoot: container not found (${
        typeof containerOrSelector === "string" ? containerOrSelector : "HTMLElement"
      })`
    );
  }

  let mounted = false;

  return {
    render(element, opts) {
      mounted = true;
      render(element, el, opts);
    },
    unmount() {
      if (!mounted) return;
      el.replaceChildren();
      mounted = false;
    },
    container: el,
  };
}
