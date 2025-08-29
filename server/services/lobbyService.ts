export class LobbyService {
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
}

export const lobbyService = new LobbyService();
