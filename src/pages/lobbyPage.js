import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "mini/jsx-runtime";
import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
const LobbyPage = () => {
    const Count = createSignal(1);
    const Chat = createSignal([]);
    const Input = createSignal("");
    const isLoadingHistory = createSignal(true);
    const loadChatHistory = async () => {
        try {
            isLoadingHistory.set(true);
            const response = await fetch("http://localhost:8080/chat/history");
            const result = await response.json();
            if (result.success && Array.isArray(result.data)) {
                Chat.set(result.data);
            }
            else {
                console.warn("[Lobby] Failed to load chat history:", result.error);
            }
        }
        catch (error) {
            console.error("[Lobby] Error loading chat history:", error);
        }
        finally {
            isLoadingHistory.set(false);
        }
    };
    const view = (_jsxs("div", { className: "p-4 max-w-2xl mx-auto", children: [_jsx("h1", { className: "text-2xl font-bold mb-2", children: "Lobby" }), _jsxs("div", { className: "mb-4", children: ["Players waiting: ", _jsx("b", { id: "player-count", children: "1" }), " / 4"] }), _jsx("div", { id: "chat-list", className: "border rounded p-3 mb-3 h-64 overflow-auto", children: _jsx("div", { className: "text-center text-gray-500 py-4", children: "Loading chat history..." }) }), _jsxs("form", { className: "flex gap-2", onSubmit: (e) => {
                    e.preventDefault();
                    const s = getSocket();
                    const text = Input.get().trim();
                    if (!text || !s.connected)
                        return;
                    s.emit("lobby:chat", text);
                    Input.set("");
                    const inputEl = document.getElementById("chat-input");
                    if (inputEl)
                        inputEl.value = "";
                }, children: [_jsx("input", { id: "chat-input", className: "flex-1 border rounded px-2 py-1", placeholder: "Say hi\u2026", value: Input.get(), onInput: (e) => Input.set(e.target.value) }), _jsx("button", { id: "send-button", className: "border rounded px-3 py-1 disabled:opacity-50", type: "submit", children: "Send" })] })] }));
    const rerenderCount = () => {
        const strong = view.querySelector("#player-count");
        if (strong)
            strong.textContent = String(Count.get());
    };
    Count.subscribe(rerenderCount);
    const rerenderChat = () => {
        const host = view.querySelector("#chat-list");
        if (!host)
            return;
        const next = (_jsx("div", { children: isLoadingHistory.get() ? (_jsx("div", { className: "text-center text-gray-500 py-4", children: "Loading chat history..." })) : Chat.get().length === 0 ? (_jsx("div", { className: "text-center text-gray-500 py-4", children: "No messages yet. Be the first to say hi!" })) : (Chat.get().map((m) => (_jsx("div", { className: "text-sm py-0.5", children: m.from === "System" ? (_jsx("span", { className: "font-bold text-gray-500", children: m.text })) : (_jsxs(_Fragment, { children: [_jsx("b", { children: m.from }), ": ", m.text, " ", _jsxs("span", { className: "opacity-60", children: ["(", new Date(m.at).toLocaleTimeString(), ")"] })] })) }, m.id)))) }));
        host.replaceChildren(...Array.from(next.childNodes));
        host.scrollTop = host.scrollHeight;
    };
    Chat.subscribe(rerenderChat);
    isLoadingHistory.subscribe(rerenderChat);
    const updateInputState = () => {
        const inputEl = view.querySelector("#chat-input");
        const buttonEl = view.querySelector("#send-button");
        const loading = isLoadingHistory.get();
        if (inputEl)
            inputEl.disabled = loading;
        if (buttonEl) {
            buttonEl.disabled = loading;
            buttonEl.textContent = loading ? "Loading..." : "Send";
        }
    };
    isLoadingHistory.subscribe(updateInputState);
    // --- socket wiring
    const socket = getSocket();
    socket.on("lobby:counter", (p) => {
        Count.set(p.count);
    });
    socket.on("lobby:chat", (m) => {
        Chat.set([...Chat.get(), m]);
    });
    // Handle page refresh/close - disconnect socket and redirect
    window.addEventListener('beforeunload', () => {
        if (socket.connected) {
            socket.disconnect();
        }
    });
    loadChatHistory();
    rerenderCount();
    rerenderChat();
    return view;
};
export default LobbyPage;
