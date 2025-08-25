# Mini Framework

A minimal, modern TypeScript framework for building reactive web applications with:
- **TSX/JSX support** for declarative UI
- **Event delegation** with CSS selectors
- **Signal-based reactive state** management
- **Client-side routing** with History API
- **Zero dependencies** - just your code and modern browsers

---

## Table of Contents
- [Quick Start](#quick-start)
- [Installation & Setup](#installation--setup)
- [Core Features](#core-features)
- [API Reference](#api-reference)
- [Examples](#examples)
- [Best Practices](#best-practices)
- [Production Deployment](#production-deployment)
- [Browser Support](#browser-support)

---

## Quick Start

```bash
npm install
npm run dev
```

```tsx
// src/index.tsx
import { createSignal } from 'mini';

const count = createSignal(0);

function Counter(): HTMLElement {
  const counterSpan = document.createElement('span');
  counterSpan.textContent = String(count.get());
  
  // Subscribe to state changes for reactive updates
  count.subscribe(value => {
    counterSpan.textContent = String(value);
  });

  return (
    <div class="counter">
      <h1>Counter App</h1>
      <p>Count: {counterSpan}</p>
      <button onclick={() => count.set(count.get() + 1)}>
        Increment
      </button>
      <button onclick={() => count.set(count.get() - 1)}>
        Decrement
      </button>
    </div>
  ) as HTMLElement;
}

// Render the app
document.getElementById('root')?.appendChild(Counter());
```

## Installation & Setup

### 1. Project Structure
```
mini-framework/
├── src/
│   ├── core/
│   │   ├── DOM.ts               # JSX/createElement implementation
│   │   ├── event.ts             # Event delegation system
│   │   ├── state.ts             # Signal-based state management
│   │   ├── router.ts            # Client-side routing
│   │   ├── jsx-runtime.ts       # JSX transform runtime
│   │   ├── jsx-dev-runtime.ts   # Dev runtime (exports from jsx-runtime)
│   │   └── index.ts             # Main exports
│   ├── jsx.d.ts                 # JSX type definitions
│   ├── style.css                # Your app styles
│   └── index.tsx                # Your app entry point
├── public/
│   └── vite.svg                 # Static assets
├── index.html                   # HTML template
├── package.json
├── tsconfig.json
└── vite.config.js
```

### 2. Package.json
```json
{
  "name": "mini-framework",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "typescript": "~5.8.3",
    "vite": "^7.1.2"
  }
}
```

### 3. TypeScript Configuration
```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ESNext", "DOM"],
    "strict": true,

    "jsx": "react-jsx",
    "jsxImportSource": "mini",

    "baseUrl": ".",
    "paths": {
      "mini": ["src/core/index.ts"],
      "mini/jsx-runtime": ["src/core/jsx-runtime.ts"],
      "mini/jsx-dev-runtime": ["src/core/jsx-dev-runtime.ts"]
    },

    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": [
    "src/**/*",
    "src/jsx.d.ts"
  ],
  "exclude": ["node_modules", "dist"]
}
```

### 4. Vite Configuration
```javascript
import { defineConfig } from 'vite'

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'mini',
  },
  resolve: {
    alias: {
      mini: '/src/core',
      'mini/jsx-runtime': '/src/core/jsx-runtime.ts',
      'mini/jsx-dev-runtime': '/src/core/jsx-dev-runtime.ts',
    },
  },
})
```

## Core Features

### 🎨 **JSX/TSX Support**
Write declarative UI components with full TypeScript support using the `mini` import alias:

```tsx
import { createSignal } from 'mini';

const button = (
  <button 
    class="btn primary" 
    onclick={() => console.log('clicked')}
    style={{ padding: '8px 16px' }}
  >
    Click Me
  </button>
);
```

### 🎯 **Event Delegation**
Efficient event handling with CSS selectors:

```tsx
import { on } from 'mini';

// Global event delegation
on('click', '.delete-btn', function(e) {
  console.log('Delete clicked:', this); // 'this' is the matched element
});
```

### ⚡ **Reactive State (Signals)**
Simple, powerful state management:

```tsx
import { createSignal } from 'mini';

const user = createSignal({ name: 'John', age: 30 });

// Subscribe to changes
const unsubscribe = user.subscribe(newUser => {
  console.log('User updated:', newUser);
});

// Update state
user.set({ name: 'Jane', age: 25 });
```

### 🧭 **Client-side Routing**
Clean URL routing with History API:

```tsx
import { addRoute, navigate, startRouter, setNotFound } from 'mini';

addRoute('/', () => renderHome());
addRoute('/about', () => renderAbout());

setNotFound((path) => {
  document.body.innerHTML = `<h1>404 - ${path} not found</h1>`;
});

startRouter();

// Navigate programmatically
navigate('/about');
```

## API Reference

### DOM Creation

#### `createElement(tag, attributes, ...children)`
Create DOM elements programmatically:

```tsx
import { createElement } from 'mini';

const element = createElement(
  'div',
  { class: 'container', onclick: () => alert('hi') },
  'Hello ',
  createElement('strong', {}, 'World')
);
```

**Supported Attributes:**
- **Event handlers**: `onclick`, `onsubmit`, `onkeydown`, etc.
- **Styles**: `style` object merged into `element.style`
- **Classes**: `class` or `className`
- **Form values**: `value` for inputs/textareas
- **Boolean attributes**: `disabled`, `checked`, etc.
- **Custom attributes**: Any other properties are set as HTML attributes

### Event System

#### `on(eventName, selector, callback)`
Register delegated event listeners:

```tsx
import { on } from 'mini';

on('click', 'button.submit', function(event) {
  // 'this' refers to the matched button element
  console.log('Submit button clicked:', this);
});
```

#### `initEvents(root?)`
Initialize event delegation on a specific root (rarely needed as `on()` auto-initializes):

```tsx
import { initEvents } from 'mini';

// Usually not needed - on() handles this automatically
initEvents(document.getElementById('my-app'));
```

#### `off(eventName?, selector?)`
Remove event listeners:

```tsx
import { off } from 'mini';

off('click', 'button.submit'); // Remove specific listener
off('click');                  // Remove all click listeners
off();                         // Remove all listeners
```

### State Management

#### `createSignal<T>(initialValue)`
Create reactive state:

```tsx
import { createSignal } from 'mini';

const count = createSignal(0);

// Get current value
console.log(count.get()); // 0

// Update value (only triggers subscribers if value changed)
count.set(1);

// Subscribe to changes
const unsubscribe = count.subscribe(newValue => {
  console.log('Count changed to:', newValue);
});

// Clean up subscription
unsubscribe();
```

**Note**: `set()` only notifies subscribers when `newValue !== currentValue` for performance.

### Routing

#### `addRoute(path, callback)`
Define routes (no parameter support currently):

```tsx
import { addRoute } from 'mini';

addRoute('/', () => {
  document.getElementById('app')?.appendChild(HomePage());
});

addRoute('/about', () => {
  document.getElementById('app')?.appendChild(AboutPage());
});
```

#### `navigate(path)`
Programmatic navigation:

```tsx
import { navigate } from 'mini';

navigate('/about');
```

#### `startRouter()`
Initialize the router (call after defining all routes):

```tsx
import { startRouter } from 'mini';

// Define routes first, then start
startRouter();
```

#### `setNotFound(handler)`
Handle 404s:

```tsx
import { setNotFound } from 'mini';

setNotFound((path) => {
  document.body.innerHTML = `<h1>Page not found: ${path}</h1>`;
});
```

## Examples

### Todo Application

```tsx
import { createSignal } from 'mini';

interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

const todos = createSignal<Todo[]>([]);
let nextId = 1;

function TodoApp(): HTMLElement {
  const input = <input type="text" placeholder="Add todo..." /> as HTMLInputElement;
  const todoList = <ul class="todo-list"></ul> as HTMLElement;

  function addTodo(): void {
    const text = input.value.trim();
    if (!text) return;
    
    todos.set([
      ...todos.get(),
      { id: nextId++, text, completed: false }
    ]);
    input.value = '';
  }

  function renderTodos(): void {
    todoList.innerHTML = '';
    todos.get().forEach(todo => {
      const li = (
        <li class={todo.completed ? 'completed' : ''}>
          <input
            type="checkbox"
            checked={todo.completed}
            onclick={() => toggleTodo(todo.id)}
          />
          <span>{todo.text}</span>
          <button onclick={() => deleteTodo(todo.id)}>Delete</button>
        </li>
      );
      todoList.appendChild(li);
    });
  }

  function toggleTodo(id: number): void {
    todos.set(
      todos.get().map(todo =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  }

  function deleteTodo(id: number): void {
    todos.set(todos.get().filter(todo => todo.id !== id));
  }

  // Subscribe to state changes
  todos.subscribe(renderTodos);

  const app = (
    <div class="todo-app">
      <h1>Todo App</h1>
      <div class="input-section">
        {input}
        <button onclick={addTodo}>Add</button>
      </div>
      {todoList}
    </div>
  ) as HTMLElement;

  // Initial render
  renderTodos();

  return app;
}

// Mount the app
document.getElementById('root')?.appendChild(TodoApp());
```

### Routing Example

```tsx
import { addRoute, navigate, startRouter, setNotFound } from 'mini';

function HomePage(): HTMLElement {
  return (
    <div>
      <h1>Home Page</h1>
      <button onclick={() => navigate('/about')}>Go to About</button>
    </div>
  ) as HTMLElement;
}

function AboutPage(): HTMLElement {
  return (
    <div>
      <h1>About Page</h1>
      <button onclick={() => navigate('/')}>Go to Home</button>
    </div>
  ) as HTMLElement;
}

function renderPage(component: HTMLElement): void {
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = '';
    app.appendChild(component);
  }
}

// Define routes
addRoute('/', () => renderPage(HomePage()));
addRoute('/about', () => renderPage(AboutPage()));

// Handle 404s
setNotFound((path) => {
  renderPage(
    <div>
      <h1>404 - Page Not Found</h1>
      <p>The page "{path}" could not be found.</p>
      <button onclick={() => navigate('/')}>Go Home</button>
    </div> as HTMLElement
  );
});

// Start the router
startRouter();
```

## Best Practices

### 🏗️ **Component Architecture**
- Create reusable component functions that return HTMLElement
- Use TypeScript interfaces for component props
- Keep components focused on a single responsibility

```tsx
interface ButtonProps {
  text: string;
  variant?: 'primary' | 'secondary';
  onClick: () => void;
}

function Button({ text, variant = 'primary', onClick }: ButtonProps): HTMLElement {
  return (
    <button 
      class={`btn btn-${variant}`} 
      onclick={onClick}
    >
      {text}
    </button>
  ) as HTMLElement;
}
```

### ⚡ **State Management**
- Use signals for reactive state that needs to trigger UI updates
- Subscribe to signals to update specific DOM elements efficiently
- Remember to clean up subscriptions to avoid memory leaks

```tsx
const user = createSignal({ name: 'John' });

// Good: Update specific elements
const nameSpan = document.createElement('span');
const unsubscribe = user.subscribe(u => {
  nameSpan.textContent = u.name;
});

// Clean up when component is removed
// unsubscribe();
```

### 🎯 **Event Handling**
- Use event delegation with `on()` for dynamic content
- Use inline event handlers for component-specific events
- The framework automatically handles event listener binding

```tsx
import { on } from 'mini';

// Global delegation for dynamic lists
on('click', '.delete-item', function() {
  // Handle delete for any .delete-item button
});

// Component-specific events
<button onclick={() => doSomething()}>Click Me</button>
```

### 🧭 **Routing**
- Define all routes before calling `startRouter()`
- Use meaningful route paths
- Currently no parameter support (e.g., `/users/:id` not supported)
- Handle 404s with `setNotFound()`

```tsx
// Simple routing without parameters
addRoute('/users', () => renderUsersList());
addRoute('/settings', () => renderSettings());
```

## Production Deployment

### SPA Configuration
Since this framework uses History API routing, you need to configure your server to serve `index.html` for all routes:

**Netlify** - Add `_redirects` file:
```
/*    /index.html   200
```

**Vercel** - Add `vercel.json`:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

**Nginx**:
```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

**Apache** - Add `.htaccess`:
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

### Build Optimization
The framework is designed to be lightweight and tree-shakeable. Use Vite's built-in optimizations:

```bash
npm run build
```

This will:
- Bundle and minify your TypeScript code
- Remove unused exports (tree-shaking)
- Optimize for modern browsers
- Generate source maps for debugging
- Output to `dist/` directory

The entire framework core is under 10KB minified + gzipped.

## Browser Support

**Supported:**
- Chrome/Edge 88+
- Firefox 87+
- Safari 14+

**Required Features:**
- ES Modules
- History API  
- Element.closest()
- Modern JavaScript (ES2020+)
- Document fragments

**Not Supported:**
- Internet Explorer (any version)
- Legacy browsers without ES Module support

---

## Framework Features & Limitations

### ✅ **What's Included:**
- TSX/JSX support with TypeScript
- Event delegation system
- Signal-based reactive state
- Client-side routing (History API)
- Zero runtime dependencies
- Full TypeScript support
- Vite integration

### ⚠️ **Current Limitations:**
- No route parameters (e.g., `/users/:id`)  
- No server-side rendering (SSR)
- No component lifecycle hooks
- No built-in animation system
- No virtual DOM (uses real DOM)
- Manual re-rendering (no automatic reactivity in JSX)

---

## Contributing

This is a minimal framework designed to be simple and understandable. If you find bugs or have suggestions for improvements, please:

1. Keep changes minimal and focused
2. Maintain TypeScript support
3. Ensure backward compatibility
4. Add examples for new features

---

## License

MIT License - feel free to use this framework in your projects!

---

**Happy coding with Mini Framework! 🚀**