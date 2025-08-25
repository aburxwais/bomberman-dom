import { createSignal, addRoute, startRouter, navigate, setNotFound } from "mini";

type Filter = "all" | "active" | "completed";

interface Todo {
    id: number;
    text: string;
    completed: boolean;
}

const loadTodos = (): Todo[] => {
    try {
        const raw = localStorage.getItem("todos");
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
};

const todos = createSignal<Todo[]>(loadTodos());
const filter = createSignal<Filter>("all");
const newTodoText = createSignal<string>("");

todos.subscribe((list) => localStorage.setItem("todos", JSON.stringify(list)));

const addTodo = (text: string) => {
    const t = text.trim();
    if (!t) return;
    const newTodo: Todo = { id: Date.now(), text: t, completed: false };
    todos.set([newTodo, ...todos.get()]);
    newTodoText.set("");
};

const updateTodo = (id: number, text: string) => {
    const val = text.trim();
    if (!val) return;
    todos.set(todos.get().map((t) => (t.id === id ? { ...t, text: val } : t)));
};

const clearCompleted = () => {
    todos.set(todos.get().filter((t) => !t.completed));
};

const activeCount = (): number => todos.get().filter((t) => !t.completed).length;


function AddForm(): HTMLElement {
    return (
        <header className="header">
            <input
                id="new-todo"
                type="text"
                placeholder="What needs to be done?"
                onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => {
                    newTodoText.set(e.currentTarget.value);
                }}
                onKeyDown={(e: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        const val = e.currentTarget.value.trim();
                        if (!val) return;
                        addTodo(val);
                        e.currentTarget.value = "";
                        e.currentTarget.focus();
                    }
                }}
            />
            <button
                id="add-btn"
                type="button"
                onClick={() => {
                    const input = document.getElementById("new-todo") as HTMLInputElement | null;
                    if (!input) return;
                    const val = input.value.trim();
                    if (!val) {
                        input.focus();
                        return;
                    }
                    addTodo(val);
                    input.value = "";
                    input.focus();
                }}
            >
                Add
            </button>
        </header>
    ) as HTMLElement;
}

function TodoItem({ todo }: { todo: Todo }): HTMLElement {
    const startEdit = (spanEl: HTMLElement) => {
        const ta = (
            <textarea className="edit-textarea scroll-style" rows={8} value={todo.text} />
        ) as HTMLTextAreaElement;

        const save = () => {
            updateTodo(todo.id, ta.value);
        };

        ta.onblur = save;
        ta.onkeydown = (e: KeyboardEvent) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                save();
            } else if (e.key === "Escape") {
                const back = (
                    <span
                        className="todoText"
                        onDblClick={(ev: MouseEvent & { currentTarget: HTMLElement }) => startEdit(ev.currentTarget)}
                    >
                        {todo.text}
                    </span>
                ) as HTMLElement;
                ta.replaceWith(back);
            }
        };

        spanEl.replaceWith(ta);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
    };

    return (
        <li className={todo.completed ? "todo-item completed" : "todo-item"}>
            <input
                type="checkbox"
                checked={todo.completed}
                className="todoCheck"
                onClick={() => {
                    todos.set(todos.get().map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t)));
                }}
            />
            <span
                className="todoText"
                onDblClick={(e: MouseEvent & { currentTarget: HTMLElement }) => startEdit(e.currentTarget)}
            >
                {todo.text}
            </span>
            <button
                className="deleteTodo"
                type="button"
                onClick={() => {
                    todos.set(todos.get().filter((t) => t.id !== todo.id));
                }}
            >
                ✖
            </button>
        </li>
    ) as HTMLElement;
}

function TodoList(): HTMLElement {
    const current = todos.get();
    const f = filter.get();
    const sorted = [...current].sort((a, b) => Number(a.completed) - Number(b.completed));
    const view =
        f === "active" ? sorted.filter((t) => !t.completed) :
            f === "completed" ? sorted.filter((t) => t.completed) :
                sorted;

    return (
        <ul className="todo-list scroll-style">
            {view.map((t) => TodoItem({ todo: t }))}
        </ul>
    ) as HTMLElement;
}

function Footer(): HTMLElement {
    const f = filter.get();
    const remaining = activeCount();

    return (
        <footer className="footer">
            <span className="todo-count"><strong>{remaining ? remaining : '0'}</strong> items left!</span>

            <ul className="filters">
                <li>
                    <button
                        type="button"
                        className={f === "all" ? "activeFilter" : ""}
                        onClick={() => navigate("/")}
                    >
                        All
                    </button>
                </li>
                <li>
                    <button
                        type="button"
                        className={f === "active" ? "activeFilter" : ""}
                        onClick={() => navigate("/active")}
                    >
                        Active
                    </button>
                </li>
                <li>
                    <button
                        type="button"
                        className={f === "completed" ? "activeFilter" : ""}
                        onClick={() => navigate("/completed")}
                    >
                        Completed
                    </button>
                </li>
            </ul>

            <button
                type="button"
                onClick={() => {
                    clearCompleted();
                }}
                className="clear-complete"
            >
                Clear Completed
            </button>
        </footer>
    ) as HTMLElement;
}


function App(): HTMLElement {
    return (
        <div className="app">
            <AddForm />
            <TodoList />
            <Footer />
        </div>
    ) as HTMLElement;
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

addRoute("/aabdeen", () => {
    document.body.innerHTML = `
        <div class="container-404">
            <h1>HELLO AABDEEN</h1>
            <textarea id="aabdeen"></textarea>
            <h1>${document.getElementById("aabdeen")?.value}</h1>
        </div>
    `;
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
    if (!root) return;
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
