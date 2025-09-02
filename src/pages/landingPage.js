import { jsx as _jsx, jsxs as _jsxs } from "mini/jsx-runtime";
import { createSignal, navigate } from "mini";
import { getSocket } from "../lib/socket";
import { setUserWaiting, isUserWaiting } from "../index";
const LandingPage = () => {
    const Username = createSignal("");
    const errorMessage = createSignal("");
    const isConnecting = createSignal(false);
    const isWaiting = createSignal(false);
    const ActivePlayerCount = createSignal(0);
    const WaitingPlayerCount = createSignal(0);
    const WaitingPlayers = createSignal([]);
    const handleSubmit = async (e) => {
        e.preventDefault();
        const inputEl = document.getElementById("username");
        const username = (inputEl?.value || Username.get()).trim();
        console.log("Submitting with username:", username, "Input value:", inputEl?.value, "Signal value:", Username.get());
        if (!username) {
            console.log("No username provided");
            return;
        }
        Username.set(username);
        errorMessage.set("");
        isConnecting.set(true);
        try {
            const res = await fetch("http://localhost:8080/nickname", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username }),
            });
            const data = await res.json();
            if (!res.ok)
                throw new Error(data.error || "Failed to join");
        }
        catch (err) {
            errorMessage.set(err instanceof Error ? err.message : "Failed to join");
            isConnecting.set(false);
            return;
        }
        const socket = getSocket();
        socket.auth = { username };
        socket.once("auth:ok", (authData) => {
            isConnecting.set(false);
            Username.set("");
            const usernameInput = document.getElementById("username");
            if (usernameInput)
                usernameInput.value = "";
            if (authData.status === 'active') {
                setUserWaiting(false);
                navigate('/lobby');
                socket.emit('lobby:chat', `${username} has joined the lobby`);
            }
            else {
                setUserWaiting(true);
                isWaiting.set(true);
                socket.emit('lobby:chat', `${username} joined the waiting list (position ${authData.position})`);
                socket.on("lobby:promoted", () => {
                    setUserWaiting(false);
                    isWaiting.set(false);
                    navigate('/lobby');
                    socket.emit('lobby:chat', `${username} has been promoted to the lobby`);
                });
            }
        });
        socket.once("auth:error", (message) => {
            isConnecting.set(false);
            errorMessage.set(message || "Unable to join");
            socket.disconnect();
        });
        socket.once("connect_error", () => {
            isConnecting.set(false);
            errorMessage.set("Connection failed. Please try again.");
            socket.disconnect();
        });
        socket.connect();
    };
    const view = (_jsxs("div", { className: "bg-gray-500 h-[100vh] flex items-center justify-center relative", children: [_jsxs("form", { className: "flex flex-col items-center justify-center gap-6 w-[70%]", onSubmit: handleSubmit, children: [_jsx("h1", { className: "text-5xl text-white", children: "AMONGUS-DOM" }), _jsx("div", { id: "error-container", className: "hidden bg-red-500 text-white p-3 rounded w-100 text-center" }), _jsx("input", { type: "text", id: "username", className: "border border-gray-300 p-2 rounded w-100", maxLength: 15, disabled: isConnecting.get(), onInput: (e) => Username.set(e.target.value) }), _jsx("button", { id: "join-btn", type: "submit", className: "bg-gray-300 text-black p-2 rounded w-40 disabled:opacity-50", disabled: isConnecting.get() || isWaiting.get(), children: isConnecting.get() ? "Connecting..." : isWaiting.get() ? "Waiting..." : "Join" })] }), _jsxs("div", { className: "w-[30%] p-6 m-6 bg-white border border-gray-300 rounded flex flex-col", children: [_jsx("h2", { className: "text-xl font-bold mb-4 text-center", children: "Game Status" }), _jsx("div", { className: "mb-4", children: _jsxs("div", { className: "text-center mb-2", children: ["Active Players: ", _jsx("span", { id: "active-count", className: "font-bold", children: "0" }), " / 4"] }) }), _jsxs("div", { id: "waiting-section", children: [_jsxs("h3", { className: "font-semibold mb-2", children: ["Waiting List (", _jsx("span", { id: "waiting-count", children: "0" }), ")"] }), _jsx("div", { id: "waiting-list", className: "space-y-1 max-h-40 overflow-y-auto", children: _jsx("div", { id: "no-waiting", className: "text-gray-500 text-sm text-center py-2", children: "No players waiting" }) })] })] })] }));
    const updateError = () => {
        const host = view.querySelector("#error-container");
        if (!host)
            return;
        const msg = errorMessage.get();
        host.textContent = msg;
        if (msg)
            host.classList.remove("hidden");
        else
            host.classList.add("hidden");
    };
    errorMessage.subscribe(updateError);
    const updateConnecting = () => {
        const inputEl = view.querySelector("#username");
        const btnEl = view.querySelector("#join-btn");
        const connecting = isConnecting.get();
        const waiting = isWaiting.get();
        if (inputEl)
            inputEl.disabled = connecting || waiting;
        if (btnEl) {
            btnEl.disabled = connecting || waiting;
            btnEl.textContent = connecting ? "Connecting..." : waiting ? "Waiting..." : "Join";
        }
    };
    isConnecting.subscribe(updateConnecting);
    isWaiting.subscribe(updateConnecting);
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
    // WebSocket listeners for real-time updates
    const socket = getSocket();
    socket.on("lobby:counter", (data) => {
        ActivePlayerCount.set(data.count);
        WaitingPlayerCount.set(data.waitingCount);
    });
    socket.on("lobby:waiting-list", (data) => {
        WaitingPlayers.set(data.waitingPlayers);
        WaitingPlayerCount.set(data.waitingPlayers.length);
    });
    window.addEventListener('popstate', (e) => {
        if (isUserWaiting() && window.location.pathname !== '/') {
            e.preventDefault();
            window.history.pushState({}, "", "/");
        }
    });
    window.addEventListener('beforeunload', () => {
        const socket = getSocket();
        if (socket.connected) {
            socket.disconnect();
        }
    });
    updateGameStatus();
    updateWaitingList();
    return view;
};
export default LandingPage;
