import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
import { ChatMsg } from "server/sockets/types";

const LobbyPage = () => {
  const Count = createSignal(1);
  const Chat = createSignal<ChatMsg[]>([]);
  const Input = createSignal("");
  const isLoadingHistory = createSignal(true);
  

  const loadChatHistory = async () => {
    try {
      isLoadingHistory.set(true);
      const response = await fetch("http://localhost:8080/chat/history");
      const result = await response.json();
      
      if (result.success && Array.isArray(result.data)) {
        Chat.set(result.data);
      } else {
        console.warn("[Lobby] Failed to load chat history:", result.error);
      }
    } catch (error) {
      console.error("[Lobby] Error loading chat history:", error);
    } finally {      
      isLoadingHistory.set(false);
    }
  };

  const view = (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Lobby</h1>

      <div className="mb-4">
        Players waiting: <b id="player-count">1</b> / 4
      </div>

      <div id="chat-list" className="border rounded p-3 mb-3 h-64 overflow-auto">
        <div className="text-center text-gray-500 py-4">Loading chat history...</div>
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e: SubmitEvent) => {
          e.preventDefault();
          const s = getSocket();
          const text = Input.get().trim();
          if (!text || !s.connected) return;
          s.emit("lobby:chat", text);
          Input.set("");
          const inputEl = document.getElementById("chat-input") as HTMLInputElement | null;
          if (inputEl) inputEl.value = "";
        }}
      >
        <input
          id="chat-input"
          className="flex-1 border rounded px-2 py-1"
          placeholder="Say hi…"
          value={Input.get()}
          onInput={(e) => Input.set((e.target as HTMLInputElement).value)}
        />
        <button 
          id="send-button"
          className="border rounded px-3 py-1 disabled:opacity-50" 
          type="submit"
        >
          Send
        </button>
      </form>
    </div>
  ) as HTMLElement;

  const rerenderCount = () => {
    const strong = view.querySelector("#player-count") as HTMLElement | null;
    if (strong) strong.textContent = String(Count.get());
  };
  Count.subscribe(rerenderCount);

  const rerenderChat = () => {
    const host = view.querySelector("#chat-list") as HTMLElement | null;
    if (!host) return;
    
    const next = (
      <div>
        {isLoadingHistory.get() ? (
          <div className="text-center text-gray-500 py-4">Loading chat history...</div>
        ) : Chat.get().length === 0 ? (
          <div className="text-center text-gray-500 py-4">No messages yet. Be the first to say hi!</div>
        ) : (
          Chat.get().map((m) => (
            <div key={m.id} className="text-sm py-0.5">
              {
                m.from === "System" ? (
                  <span className="font-bold text-gray-500">{m.text}</span>
                ) : (
                  <>
                    <b>{m.from}</b>: {m.text}{" "}
                    <span className="opacity-60">({new Date(m.at).toLocaleTimeString()})</span>
                  </>
                )
              }
            </div>
          ))
        )}
      </div>
    ) as HTMLElement;
    
    host.replaceChildren(...Array.from(next.childNodes));
    host.scrollTop = host.scrollHeight;
  };
  Chat.subscribe(rerenderChat);
  isLoadingHistory.subscribe(rerenderChat);

  const updateInputState = () => {
    const inputEl = view.querySelector("#chat-input") as HTMLInputElement | null;
    const buttonEl = view.querySelector("#send-button") as HTMLButtonElement | null;
    const loading = isLoadingHistory.get();
    
    if (inputEl) inputEl.disabled = loading;
    if (buttonEl) {
      buttonEl.disabled = loading;
      buttonEl.textContent = loading ? "Loading..." : "Send";
    }
  };
  isLoadingHistory.subscribe(updateInputState);

  // --- socket wiring
  const socket = getSocket();

  socket.on("lobby:counter", (p: { count: number; waitingCount: number }) => {
    Count.set(p.count);
  });

  socket.on("lobby:chat", (m: ChatMsg) => {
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
