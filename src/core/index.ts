// Export all core functionality
export { createElement } from './DOM';
export { on, off, initEvents, onWindow, offWindow } from './event';
export { createSignal, effect } from './state';
export type { Signal } from './state';
export { addRoute, navigate, startRouter, setNotFound } from './router';
export { createRoot, render } from './mount';

// Export JSX runtime
export { jsx, Fragment } from './jsx-runtime';

