export class LobbyService {
    private members = new Set<string>();
    private waitingList = new Set<string>();
    private socketToUsername = new Map<string, string>();
    private usernameToSocket = new Map<string, string>();
    private readonly MAX_ACTIVE_PLAYERS = 4;
    private gameActive = false;

    add(socketId: string, username?: string) {
        if (username) {
            // If username is already connected, remove the old connection
            const existingSocket = this.usernameToSocket.get(username);
            if (existingSocket) {
                console.log(`[LobbyService] Username ${username} already connected, removing old socket ${existingSocket}`);
                this.remove(existingSocket);
            }
            this.socketToUsername.set(socketId, username);
            this.usernameToSocket.set(username, socketId);
        }
        console.log(`[LobbyService] Adding ${socketId} (${username}). Current active: ${this.members.size}, waiting: ${this.waitingList.size}`);
        if (this.members.size < this.MAX_ACTIVE_PLAYERS) {
            this.members.add(socketId);
            console.log(`[LobbyService] Added ${socketId} as active player`);
            return { status: 'active', position: null };
        } else {
            this.waitingList.add(socketId);
            console.log(`[LobbyService] Added ${socketId} to waiting list at position ${this.waitingList.size}`);
            return { status: 'waiting', position: this.waitingList.size };
        }
    }

    remove(socketId: string) {
        const wasActive = this.members.delete(socketId);
        this.waitingList.delete(socketId);
        const username = this.socketToUsername.get(socketId);
        if (username) {
            this.usernameToSocket.delete(username);
        }
        this.socketToUsername.delete(socketId);
        
        if (wasActive && this.waitingList.size > 0) {
            const nextPlayer = this.waitingList.values().next().value;
            this.waitingList.delete(nextPlayer);
            this.members.add(nextPlayer);
            return { promotedPlayer: nextPlayer };
        }
        return { promotedPlayer: null };
    }

    count(): number {
        return this.members.size;
    }

    waitingCount(): number {
        return this.waitingList.size;
    }

    getActiveMembers(): string[] {
        return Array.from(this.members);
    }

    getWaitingMembers(): string[] {
        return Array.from(this.waitingList).map(socketId => 
            this.socketToUsername.get(socketId) || socketId
        );
    }

    isActive(socketId: string): boolean {
        return this.members.has(socketId);
    }

    isWaiting(socketId: string): boolean {
        return this.waitingList.has(socketId);
    }

    getSocketIdByUsername(username: string): string | undefined {
        return this.usernameToSocket.get(username);
    }

    startGame() {
        console.log("[LobbyService] Starting game - marking as active");
        this.gameActive = true;
    }

    endGame() {
        console.log("[LobbyService] Ending game - marking as inactive");
        this.gameActive = false;
    }

    isGameActive(): boolean {
        return this.gameActive;
    }

    reset() {
        console.log("[LobbyService] Resetting lobby state");
        this.members.clear();
        this.waitingList.clear();
        this.socketToUsername.clear();
        this.usernameToSocket.clear();
        this.gameActive = false;
    }
}

export const lobbyService = new LobbyService();
