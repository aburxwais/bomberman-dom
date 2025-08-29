import { createSignal } from "mini";
import { getSocket } from "../lib/socket";

type ChatMsg = { id: string; from: string; text: string; at: number };

const LobbyPage = () => {
  const Count = createSignal(1);
  const Chat = createSignal<ChatMsg[]>([]);
  const Input = createSignal("");

  // --- static view (built with TSX only)
  const view = (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Lobby</h1>

      <div className="mb-4">
        Players waiting: <b id="player-count">1</b> / 4
      </div>

      <div id="chat-list" className="border rounded p-3 mb-3 h-64 overflow-auto">
        {Chat.get().map((m) => (
          <div className="text-sm py-0.5">
            <b>{m.from}</b>: {m.text}{" "}
            <span className="opacity-60">({new Date(m.at).toLocaleTimeString()})</span>
          </div>
        ))}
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
        <button className="border rounded px-3 py-1" type="submit">
          Send
        </button>
      </form>
    </div>
  ) as HTMLElement;

  // --- reactive rerenders (no createElement; replaceChildren with fresh TSX)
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
        {Chat.get().map((m) => (
          <div className="text-sm py-0.5">
            <b>{m.from}</b>: {m.text}{" "}
            <span className="opacity-60">({new Date(m.at).toLocaleTimeString()})</span>
          </div>
        ))}
      </div>
    ) as HTMLElement;
    host.replaceChildren(...Array.from(next.childNodes));
    host.scrollTop = host.scrollHeight;
  };
  Chat.subscribe(rerenderChat);

  // --- socket wiring
  const socket = getSocket();
  if (!socket.connected) {
    const nick = localStorage.getItem("nick") || "";
    if (nick) socket.auth = { username: nick };
    socket.connect();
  }

  socket.on("lobby:counter", (p: { count: number }) => {
    Count.set(p.count);
  });

  socket.on("lobby:chat", (m: ChatMsg) => {
    Chat.set([...Chat.get(), m]);
  });

  // initial paint sync
  rerenderCount();
  rerenderChat();

  return view;
};

export default LobbyPage;
