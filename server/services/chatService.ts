import { ChatMsg } from "../sockets/types";

export class ChatService {
  private history: ChatMsg[] = [];
  private maxLength = 500;

  makeChat(from: string, text: string): ChatMsg {
    const cleanFrom = String(from || "").slice(0, 50);
    const cleanText = String(text || "").slice(0, 300);
    const at = Date.now();
    return {
      id: `${at}_${Math.random().toString(36).slice(2, 8)}`,
      from: cleanFrom,
      text: cleanText,
      at,
    };
  }



  addMessage(from: string, text: string): ChatMsg {
    const msg = this.makeChat(from, text);
    this.history.push(msg);
    if (this.history.length > this.maxLength) {
      this.history.splice(0, this.history.length - this.maxLength);
    }

    return msg;
  }

  push(msg: ChatMsg): void {
    this.history.push(msg);
    if (this.history.length > this.maxLength) {
      this.history.splice(0, this.history.length - this.maxLength);
    }
  }

  getHistory(): ChatMsg[] {
    return this.history.slice();
  }

  getLast(n: number): ChatMsg[] {
    const k = Math.max(0, Math.floor(n));
    return this.history.slice(-k);
  }

  clear(): void {
    this.history.length = 0;
  }

  setMaxLength(n: number): void {
    this.maxLength = Math.max(1, Math.floor(n));
    if (this.history.length > this.maxLength) {
      this.history.splice(0, this.history.length - this.maxLength);
    }
  }

  size(): number {
    return this.history.length;
  }
}

export const chatService = new ChatService();
