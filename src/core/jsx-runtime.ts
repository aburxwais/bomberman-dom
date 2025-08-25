import { createElement } from './DOM';

// JSX factory for automatic runtime
export function jsx(
  tag: string | ((props: any) => any),
  props: any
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
  return createElement(tag, attrs, ...childrenArray);
}

// For compatibility
export { jsx as jsxs, jsx as jsxDEV };

export function Fragment(props: { children?: any }): DocumentFragment {
  const fragment = document.createDocumentFragment();
  if (props.children) {
    const children = Array.isArray(props.children) ? props.children : [props.children];
    children.forEach((child: any) => {
      if (child instanceof Node) {
        fragment.appendChild(child);
      } else if (typeof child === 'string' || typeof child === 'number') {
        fragment.appendChild(document.createTextNode(String(child)));
      }
    });
  }
  return fragment;
}