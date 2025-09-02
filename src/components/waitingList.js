import { jsx as _jsx, jsxs as _jsxs } from "mini/jsx-runtime";
import { createSignal } from "mini";
import { getSocket } from "../lib/socket";
export const WaitingList = () => {
    const ActivePlayerCount = createSignal(0);
    const WaitingPlayerCount = createSignal(0);
    const WaitingPlayers = createSignal([]);
    const view = (_jsxs("div", { className: "bg-white border border-gray-300 rounded p-4", children: [_jsx("h2", { className: "text-xl font-bold mb-4 text-center", children: "Game Status" }), _jsx("div", { className: "mb-4", children: _jsxs("div", { className: "text-center mb-2", children: ["Active Players: ", _jsx("span", { id: "active-count", className: "font-bold", children: "0" }), " / 4"] }) }), _jsxs("div", { id: "waiting-section", children: [_jsxs("h3", { className: "font-semibold mb-2", children: ["Waiting List (", _jsx("span", { id: "waiting-count", children: "0" }), ")"] }), _jsx("div", { id: "waiting-list", className: "space-y-1 max-h-40 overflow-y-auto", children: _jsx("div", { id: "no-waiting", className: "text-gray-500 text-sm text-center py-2", children: "No players waiting" }) })] })] }));
    const updateGameStatus = () => {
        const activeCountEl = view.querySelector("#active-count");
        const waitingCountEl = view.querySelector("#waiting-count");
        if (activeCountEl)
            activeCountEl.textContent = String(ActivePlayerCount.get());
        if (waitingCountEl)
            waitingCountEl.textContent = String(WaitingPlayerCount.get());
    };
    ActivePlayerCount.subscribe(updateGameStatus);
    WaitingPlayerCount.subscribe(updateGameStatus);
    const updateWaitingList = () => {
        const listEl = view.querySelector("#waiting-list");
        const noWaitingEl = view.querySelector("#no-waiting");
        if (!listEl)
            return;
        const waitingPlayers = WaitingPlayers.get();
        if (waitingPlayers.length === 0) {
            if (noWaitingEl)
                noWaitingEl.style.display = 'block';
            Array.from(listEl.children).forEach(child => {
                if (child.id !== 'no-waiting')
                    child.remove();
            });
        }
        else {
            if (noWaitingEl)
                noWaitingEl.style.display = 'none';
            Array.from(listEl.children).forEach(child => {
                if (child.id !== 'no-waiting')
                    child.remove();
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
    socket.on("lobby:counter", (p) => {
        ActivePlayerCount.set(p.count);
        WaitingPlayerCount.set(p.waitingCount);
    });
    socket.on("lobby:waiting-list", (p) => {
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
