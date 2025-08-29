import type { ChatMsg } from "../sockets/types";

export class LobbyService {
    // store sockets by id (or any metadata you want)
    private members = new Set<string>();

    add(socketId: string) {
        this.members.add(socketId);
    }
    remove(socketId: string) {
        this.members.delete(socketId);
    }
    count(): number {
        return this.members.size;
    }

    makeChat(from: string, text: string): ChatMsg {        
        return {
            id: `${Date.now()}_${Math.random()}`,
            from,
            text: String(text).slice(0, 300),
            at: Date.now(),
        };
    }
}
