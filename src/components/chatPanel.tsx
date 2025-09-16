import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
import { ChatMsg } from "server/sockets/types";
import { loadChatHistory, rerenderChat } from "../utils/chatUtils";

interface ChatPanelProps {
  height?: string;
  width?: string;
  onSubmit?: () => void;
}

const ChatPanel = ({ height = "576px", width = "320px", onSubmit }: ChatPanelProps) => {
  const chatInput = createSignal("");
  const isLoadingHistory = createSignal(true);
  const Chat = createSignal<ChatMsg[]>([]);

  const chatPanel = (
    <aside
      className="flex flex-col font-mono text-white bg-gray-900/70 border border-gray-700 justify-between rounded-lg"
      style={{ height, width }}
    >
      <div
        id="chat-list"
        className="rounded p-3 custom-scrollbar mb-3 h-full overflow-auto"
      >
        <div className="text-center text-gray-500 py-4">
          Loading chat history...
        </div>
      </div>

      <form
        className="flex justify-center gap-2 p-2"
        onSubmit={(e: SubmitEvent) => {
          e.preventDefault();
          if (onSubmit) onSubmit();
          const socket = getSocket();
          const text = chatInput.get().trim();
          if (!text || !socket.connected) return;
          socket.emit("chat", text);
          chatInput.set("");
          const inputEl = chatPanel.querySelector("#chat-input") as HTMLInputElement | null;
          if (inputEl) inputEl.value = "";
        }}
      >
        <input
          id="chat-input"
          className="flex-1 border border-gray-400 rounded-2xl outline-none px-2 py-1 text-sm h-8"
          placeholder="Chat here..."
          autoComplete="off"
          value={chatInput.get()}
          onInput={(e) => chatInput.set((e.target as HTMLInputElement).value)}
        />
        <button
          id="send-button"
          className="border border-gray-400 text-xs hover:cursor-pointer hover:bg-gray-800 transition-all rounded-2xl px-3 py-1 disabled:opacity-50"
          style={"font-family: 'Space Nova';"}
          type="submit"
        >
          Send
        </button>
      </form>
    </aside>
  ) as HTMLElement;

  // Set up chat functionality
  Chat.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector("#chat-list") as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });
  });

  isLoadingHistory.subscribe(() => {
    rerenderChat({
      host: chatPanel.querySelector("#chat-list") as HTMLElement,
      chat: Chat,
      isLoadingHistory,
    });
  });

  const socket = getSocket();
  socket.on("chat", (m: ChatMsg) => {
    Chat.set([...Chat.get(), m]);
  });

  // Load chat history and initial render
  loadChatHistory({ isLoadingHistory, Chat });
  rerenderChat({
    host: chatPanel.querySelector("#chat-list") as HTMLElement,
    chat: Chat,
    isLoadingHistory,
  });

  return chatPanel;
};

export default ChatPanel;