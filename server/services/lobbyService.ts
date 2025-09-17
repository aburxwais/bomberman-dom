import { chatService } from "./chatService";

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
                this.remove(existingSocket);
            }
            this.socketToUsername.set(socketId, username);
            this.usernameToSocket.set(username, socketId);
        }
        if (this.members.size < this.MAX_ACTIVE_PLAYERS && !this.gameActive) {
            this.members.add(socketId);
            return { status: 'active', position: null };
        } else {
            this.waitingList.add(socketId);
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
        
        if (wasActive && this.waitingList.size > 0 && !this.gameActive) {
            const nextPlayer = this.waitingList.values().next().value;
            if (typeof nextPlayer === "string") {
                this.waitingList.delete(nextPlayer);
                this.members.add(nextPlayer);
                return { promotedPlayer: nextPlayer };
            }
            return { promotedPlayer: null };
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
        
        // Promote waiting players to fill the lobby when game ends
        const promotedPlayers: string[] = [];
        while (this.members.size < this.MAX_ACTIVE_PLAYERS && this.waitingList.size > 0) {
            const nextPlayer = this.waitingList.values().next().value;
            if (typeof nextPlayer === "string") {
                this.waitingList.delete(nextPlayer);
                this.members.add(nextPlayer);
                promotedPlayers.push(nextPlayer);
                console.log(`[LobbyService] Promoted ${nextPlayer} from waiting to active`);
            }
        }

        chatService.clear();

        
        return { promotedPlayers };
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
        chatService.clear();
    }
}

export const lobbyService = new LobbyService();
