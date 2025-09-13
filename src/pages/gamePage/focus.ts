// focus.ts
export function focusGame() {
    const el = document.getElementById("game-shell") as HTMLElement | null;
    if (el) el.focus();
  }
  
  export function focusChat() {
    const el = document.getElementById("chat-input") as HTMLInputElement | null;
    if (el) el.focus();
  }
  