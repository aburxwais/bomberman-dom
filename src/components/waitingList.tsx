import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
import { WaitingListUpdate } from "server/sockets/types";

export const WaitingList = () => {
    const ActivePlayerCount = createSignal(0);
    const WaitingPlayerCount = createSignal(0);
    const WaitingPlayers = createSignal<string[]>([]);

    const view = (
        <div className="bg-white border border-gray-300 rounded p-4">
            <h2 className="text-xl font-bold mb-4 text-center">Game Status</h2>
            
            <div className="mb-4">
                <div className="text-center mb-2">
                    Active Players: <span id="active-count" className="font-bold">0</span> / 4
                </div>
            </div>
            
            <div id="waiting-section">
                <h3 className="font-semibold mb-2">Waiting List (<span id="waiting-count">0</span>)</h3>
                <div id="waiting-list" className="space-y-1 max-h-40 overflow-y-auto">
                    <div id="no-waiting" className="text-gray-500 text-sm text-center py-2">No players waiting</div>
                </div>
            </div>
        </div>
    ) as HTMLElement;

    const updateGameStatus = () => {
        const activeCountEl = view.querySelector("#active-count") as HTMLElement | null;
        const waitingCountEl = view.querySelector("#waiting-count") as HTMLElement | null;
        
        if (activeCountEl) activeCountEl.textContent = String(ActivePlayerCount.get());
        if (waitingCountEl) waitingCountEl.textContent = String(WaitingPlayerCount.get());
    };
    ActivePlayerCount.subscribe(updateGameStatus);
    WaitingPlayerCount.subscribe(updateGameStatus);
    
    const updateWaitingList = () => {
        const listEl = view.querySelector("#waiting-list") as HTMLElement | null;
        const noWaitingEl = view.querySelector("#no-waiting") as HTMLElement | null;
        
        if (!listEl) return;
        
        const waitingPlayers = WaitingPlayers.get();
        
        if (waitingPlayers.length === 0) {
            if (noWaitingEl) noWaitingEl.style.display = 'block';
            Array.from(listEl.children).forEach(child => {
                if (child.id !== 'no-waiting') child.remove();
            });
        } else {
            if (noWaitingEl) noWaitingEl.style.display = 'none';
            
            Array.from(listEl.children).forEach(child => {
                if (child.id !== 'no-waiting') child.remove();
            });
            
            waitingPlayers.forEach((player, index) => {
                const playerDiv = document.createElement('div');
                playerDiv.className = 'text-sm border-b border-gray-200 py-1';
                playerDiv.textContent = `${index + 1}. ${player}`;
                listEl.appendChild(playerDiv);
            });
        }
    };
    WaitingPlayers.subscribe(updateWaitingList);
    
    // Connect to socket for real-time updates
    const socket = getSocket();
    
    socket.on("lobby:counter", (p: { count: number; waitingCount: number }) => {
        ActivePlayerCount.set(p.count);
        WaitingPlayerCount.set(p.waitingCount);
    });
    
    socket.on("lobby:waiting-list", (p: WaitingListUpdate) => {
        WaitingPlayers.set(p.waitingPlayers);
    });
    
    // Connect if not already connected
    if (!socket.connected) {
        socket.connect();
    }
    
    // Initial render
    updateGameStatus();
    updateWaitingList();

    return view;
};