// Type definitions
type EventHandler<T extends Event = Event> = (event: T) => void;

interface StyleObject {
  [key: string]: string | number;
}

export interface ElementAttributes {
  [key: string]: string | number | boolean | EventHandler<Event> | StyleObject | null | undefined;
  style?: StyleObject;
  value?: string;
  class?: string;
  className?: string;
}

type Child = string | number | EventHandler | Node | Child[] | null | undefined;

export function createElement(
  tag: string, 
  attrs: ElementAttributes = {}, 
  ...children: Child[]
): HTMLElement {
  if (typeof tag !== "string") {
    throw new Error(`Invalid tag name: ${tag}`);
  }  

  const el = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (key.startsWith("on") && typeof value === "function") {
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (key === "style" && typeof value === "object" && value !== null) {
      Object.assign(el.style, value as StyleObject);
    } else if (key === "value" && (tag === "textarea" || tag === "input")) {
      (el as HTMLInputElement | HTMLTextAreaElement).value = String(value);
    } else if (key === "className" || key === "class") {
      if (value) el.setAttribute("class", String(value));
    } else if (typeof value === "boolean") {
      if (value) el.setAttribute(key, "");
    } else if (value != null) {
      el.setAttribute(key, String(value));
    }
  }

  const appendChild = (child: Child): void => {
    if (Array.isArray(child)) {
      child.forEach(appendChild);
    } else if (child instanceof Node) {
      el.appendChild(child);
    } else if (typeof child === "string" || typeof child === "number") {
      el.appendChild(document.createTextNode(String(child)));
    }
    // null and undefined children are ignored
  };

  children.forEach(appendChild);
  return el;
}