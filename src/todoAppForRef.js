import { jsx as _jsx, jsxs as _jsxs } from "mini/jsx-runtime";
import { createSignal, addRoute, startRouter, navigate, setNotFound } from "mini";
const loadTodos = () => {
    try {
        const raw = localStorage.getItem("todos");
        return raw ? JSON.parse(raw) : [];
    }
    catch {
        return [];
    }
};
const todos = createSignal(loadTodos());
const filter = createSignal("all");
const newTodoText = createSignal("");
todos.subscribe((list) => localStorage.setItem("todos", JSON.stringify(list)));
const addTodo = (text) => {
    const t = text.trim();
    if (!t)
        return;
    const newTodo = { id: Date.now(), text: t, completed: false };
    todos.set([newTodo, ...todos.get()]);
    newTodoText.set("");
};
const updateTodo = (id, text) => {
    const val = text.trim();
    if (!val)
        return;
    todos.set(todos.get().map((t) => (t.id === id ? { ...t, text: val } : t)));
};
const clearCompleted = () => {
    todos.set(todos.get().filter((t) => !t.completed));
};
const activeCount = () => todos.get().filter((t) => !t.completed).length;
function AddForm() {
    return (_jsxs("header", { className: "header", children: [_jsx("input", { id: "new-todo", type: "text", placeholder: "What needs to be done?", onInput: (e) => {
                    newTodoText.set(e.currentTarget.value);
                }, onKeyDown: (e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        const val = e.currentTarget.value.trim();
                        if (!val)
                            return;
                        addTodo(val);
                        e.currentTarget.value = "";
                        e.currentTarget.focus();
                    }
                } }), _jsx("button", { id: "add-btn", type: "button", onClick: () => {
                    const input = document.getElementById("new-todo");
                    if (!input)
                        return;
                    const val = input.value.trim();
                    if (!val) {
                        input.focus();
                        return;
                    }
                    addTodo(val);
                    input.value = "";
                    input.focus();
                }, children: "Add" })] }));
}
function TodoItem({ todo }) {
    const startEdit = (spanEl) => {
        const ta = (_jsx("textarea", { className: "edit-textarea scroll-style", rows: 8, value: todo.text }));
        const save = () => {
            updateTodo(todo.id, ta.value);
        };
        ta.onblur = save;
        ta.onkeydown = (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                save();
            }
            else if (e.key === "Escape") {
                const back = (_jsx("span", { className: "todoText", onDblClick: (ev) => startEdit(ev.currentTarget), children: todo.text }));
                ta.replaceWith(back);
            }
        };
        spanEl.replaceWith(ta);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
    };
    return (_jsxs("li", { className: todo.completed ? "todo-item completed" : "todo-item", children: [_jsx("input", { type: "checkbox", checked: todo.completed, className: "todoCheck", onClick: () => {
                    todos.set(todos.get().map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t)));
                } }), _jsx("span", { className: "todoText", onDblClick: (e) => startEdit(e.currentTarget), children: todo.text }), _jsx("button", { className: "deleteTodo", type: "button", onClick: () => {
                    todos.set(todos.get().filter((t) => t.id !== todo.id));
                }, children: "\u2716" })] }));
}
function TodoList() {
    const current = todos.get();
    const f = filter.get();
    const sorted = [...current].sort((a, b) => Number(a.completed) - Number(b.completed));
    const view = f === "active" ? sorted.filter((t) => !t.completed) :
        f === "completed" ? sorted.filter((t) => t.completed) :
            sorted;
    return (_jsx("ul", { className: "todo-list scroll-style", children: view.map((t) => TodoItem({ todo: t })) }));
}
function Footer() {
    const f = filter.get();
    const remaining = activeCount();
    return (_jsxs("footer", { className: "footer", children: [_jsxs("span", { className: "todo-count", children: [_jsx("strong", { children: remaining ? remaining : '0' }), " items left!"] }), _jsxs("ul", { className: "filters", children: [_jsx("li", { children: _jsx("button", { type: "button", className: f === "all" ? "activeFilter" : "", onClick: () => navigate("/"), children: "All" }) }), _jsx("li", { children: _jsx("button", { type: "button", className: f === "active" ? "activeFilter" : "", onClick: () => navigate("/active"), children: "Active" }) }), _jsx("li", { children: _jsx("button", { type: "button", className: f === "completed" ? "activeFilter" : "", onClick: () => navigate("/completed"), children: "Completed" }) })] }), _jsx("button", { type: "button", onClick: () => {
                    clearCompleted();
                }, className: "clear-complete", children: "Clear Completed" })] }));
}
function App() {
    return (_jsxs("div", { className: "app", children: [_jsx(AddForm, {}), _jsx(TodoList, {}), _jsx(Footer, {})] }));
}
addRoute("/", () => {
    filter.set("all");
});
addRoute("/active", () => {
    filter.set("active");
});
addRoute("/completed", () => {
    filter.set("completed");
});
setNotFound((path) => {
    document.body.innerHTML = `
        <div class="container-404">
            <h1>404 Page Not Found</h1>
            <p>${path} Is Not Found</p>
        </div>
    `;
});
function initApp() {
    const root = document.getElementById("root");
    if (!root)
        return;
    root.innerHTML = "";
    root.appendChild(App());
    const rerenderList = () => {
        const next = TodoList();
        const listEl = document.querySelector('.todo-list');
        listEl?.replaceChildren(...Array.from(next.childNodes));
    };
    const rerenderFooter = () => {
        const next = Footer();
        const footerEl = document.querySelector('.footer');
        footerEl?.replaceWith(next);
    };
    todos.subscribe(() => {
        rerenderList();
        rerenderFooter();
    });
    filter.subscribe(() => {
        rerenderList();
        rerenderFooter();
    });
}
initApp();
startRouter();
