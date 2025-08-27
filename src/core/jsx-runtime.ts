import { createElement } from './DOM';
import type { ElementAttributes } from './DOM';

type ReactNode = string | number | boolean | null | undefined | HTMLElement | DocumentFragment | ReactNode[];

// JSX factory for automatic runtime
export function jsx(
  tag: string | ((props: Record<string, unknown>) => HTMLElement | DocumentFragment),
  props: Record<string, unknown> | null
): HTMLElement | DocumentFragment {
  const { children, ...attrs } = props || {};
  
  if (typeof tag === 'function') {
    return tag({ ...attrs, children });
  }

  if (attrs.className) {
    attrs.class = attrs.className;
    delete attrs.className; 
  }

  const childrenArray = children ? (Array.isArray(children) ? children : [children]) : [];
  return createElement(tag, attrs as ElementAttributes, ...childrenArray);
}

// For compatibility
export { jsx as jsxs, jsx as jsxDEV };

export function Fragment(props: { children?: ReactNode }): DocumentFragment {
  const fragment = document.createDocumentFragment();
  if (props.children) {
    const children = Array.isArray(props.children) ? props.children : [props.children];
    children.forEach((child: ReactNode) => {
      if (child instanceof Node) {
        fragment.appendChild(child);
      } else if (typeof child === 'string' || typeof child === 'number') {
        fragment.appendChild(document.createTextNode(String(child)));
      }
    });
  }
  return fragment;
}