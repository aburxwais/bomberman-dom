// src/utils/rerenderChat.ts
import type { Signal } from "mini"; // assuming createSignal returns this type
import type { ChatMsg } from "server/sockets/types";

type RerenderChatProps = {
  host: HTMLElement | null;              // container for chat messages (#chat-list)
  chat: Signal<ChatMsg[]>;               // reactive signal for chat messages
  isLoadingHistory: Signal<boolean>;     // reactive signal for history loading state
};

export const rerenderChat = ({ host, chat, isLoadingHistory }: RerenderChatProps) => {
  if (!host) return;

  const next = (
    <div>
      {isLoadingHistory.get() ? (
        <div className="text-center text-gray-500 py-4">Loading chat history...</div>
      ) : chat.get().length === 0 ? (
        <div className="text-center text-gray-500 py-4">No messages yet. Be the first to say hi!</div>
      ) : (
        chat.get().map((m) => (
          <div key={m.id} className="text-sm py-0.5">
            {m.from === "System" ? (
              <span className="font-bold text-gray-500">{m.text}</span>
            ) : (
              <>
                <b>{m.from}</b>: {m.text}{" "}
                <span className="opacity-60">({new Date(m.at).toLocaleTimeString()})</span>
              </>
            )}
          </div>
        ))
      )}
    </div>
  ) as HTMLElement;

  host.replaceChildren(...Array.from(next.childNodes));
  host.scrollTop = host.scrollHeight;
};

type loadChatHistoryProps = {
  Chat: Signal<ChatMsg[]>;               // reactive signal for chat messages
  isLoadingHistory: Signal<boolean>;     // reactive signal for history loading state
}


export const loadChatHistory = async ({ isLoadingHistory, Chat }:loadChatHistoryProps) => {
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
