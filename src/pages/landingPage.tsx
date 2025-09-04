import { createSignal, navigate, onWindow } from "mini";
import { getSocket } from "../lib/socket";
import { setUserWaiting, isUserWaiting } from "../index";

const LandingPage = () => {
  const Username = createSignal("");
  const errorMessage = createSignal("");
  const isConnecting = createSignal(false);
  const isWaiting = createSignal(false);
  const ActivePlayerCount = createSignal(0);
  const WaitingPlayerCount = createSignal(0);
  const WaitingPlayers = createSignal<string[]>([]);
  const timerActive = createSignal(false);
  const timeLeft = createSignal(0);
  const gameOngoing = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const inputEl = document.getElementById("username") as HTMLInputElement | null;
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
      if (!res.ok) throw new Error(data.error || "Failed to join");
    } catch (err) {
      errorMessage.set(err instanceof Error ? err.message : "Failed to join");
      isConnecting.set(false);
      return;
    }

    const socket = getSocket();
    
    if (socket.connected) {
      socket.disconnect();
    }
    
    socket.auth = { username };

    socket.once("auth:ok", (authData: { youId: string; nick: string; status: 'active' | 'waiting'; position?: number }) => {
      isConnecting.set(false);
      Username.set("");
      const usernameInput = document.getElementById("username") as HTMLInputElement | null;
      if (usernameInput) usernameInput.value = "";
      if (authData.status === 'active') {
        setUserWaiting(false);
        navigate('/lobby');
        socket.emit('lobby:chat', `${username} has joined the lobby`);
      } else {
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

    socket.once("auth:error", (message: string) => {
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

  const view = (
    <div className="bg-gray-500 h-[100vh] flex items-center justify-center relative">
      <form className="flex flex-col items-center justify-center gap-6 w-[70%]" onSubmit={handleSubmit}>
        <h1 className="text-5xl text-white">AMONGUS-DOM</h1>

        <div
          id="error-container"
          className="hidden bg-red-500 text-white p-3 rounded w-100 text-center"
        />

        <div id="timer-container" className="timer-container text-center" style={{ display: (timerActive.get() || gameOngoing.get()) ? 'block' : 'none' }}>
          {gameOngoing.get() ? (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
              <div className="text-lg font-semibold">Game in Progress</div>
              <div className="text-base text-green-600">Players are currently in game</div>
            </div>
          ) : (
            <div className="bg-orange-100 border border-orange-400 text-orange-700 px-4 py-2 rounded">
              <div className="text-lg font-semibold">Game starting in:</div>
              <div className="text-3xl font-bold text-orange-600 timer-display">{timeLeft.get()}s</div>
            </div>
          )}
        </div>

        <input
          type="text"
          id="username"
          className="border border-gray-300 p-2 rounded w-100"
          maxLength={15}
          disabled={isConnecting.get()}
          onInput={(e) => Username.set((e.target as HTMLInputElement).value)}
        />

        <button
          id="join-btn"
          type="submit"
          className="bg-gray-300 text-black p-2 rounded w-40 disabled:opacity-50"
          disabled={isConnecting.get() || isWaiting.get()}
        >
          {isConnecting.get() ? "Connecting..." : isWaiting.get() ? "Waiting..." : "Join"}
        </button>
      </form>
      <div className="w-[30%] p-6 m-6 bg-white border border-gray-300 rounded flex flex-col">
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
    </div>
  ) as HTMLElement;

  const updateError = () => {
    const host = view.querySelector("#error-container") as HTMLElement | null;
    if (!host) return;
    const msg = errorMessage.get();
    host.textContent = msg;
    if (msg) host.classList.remove("hidden");
    else host.classList.add("hidden");
  };
  errorMessage.subscribe(updateError);

  const updateConnecting = () => {
    const inputEl = view.querySelector("#username") as HTMLInputElement | null;
    const btnEl = view.querySelector("#join-btn") as HTMLButtonElement | null;
    const connecting = isConnecting.get();
    const waiting = isWaiting.get();
    if (inputEl) inputEl.disabled = connecting || waiting;
    if (btnEl) {
      btnEl.disabled = connecting || waiting;
      btnEl.textContent = connecting ? "Connecting..." : waiting ? "Waiting..." : "Join";
    }
  };
  isConnecting.subscribe(updateConnecting);
  isWaiting.subscribe(updateConnecting);
  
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

  const updateTimer = () => {
    const timerContainer = view.querySelector("#timer-container") as HTMLElement | null;
    if (timerContainer) {
      const shouldShow = timerActive.get() || gameOngoing.get();
      timerContainer.style.display = shouldShow ? "block" : "none";
      
      if (shouldShow) {
        if (gameOngoing.get()) {
          timerContainer.innerHTML = `
            <div class="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
              <div class="text-lg font-semibold">Game in Progress</div>
              <div class="text-base text-green-600">Players are currently in game</div>
            </div>
          `;
        } else {
          timerContainer.innerHTML = `
            <div class="bg-orange-100 border border-orange-400 text-orange-700 px-4 py-2 rounded">
              <div class="text-lg font-semibold">Game starting in:</div>
              <div class="text-3xl font-bold text-orange-600 timer-display">${timeLeft.get()}s</div>
            </div>
          `;
        }
      }
    }
  };
  timerActive.subscribe(updateTimer);
  timeLeft.subscribe(updateTimer);
  gameOngoing.subscribe(updateTimer);
  
  const socket = getSocket();
  
  socket.on("lobby:counter", (data: { count: number; waitingCount: number }) => {
    ActivePlayerCount.set(data.count);
    WaitingPlayerCount.set(data.waitingCount);
  });

  socket.on("lobby:waiting-list", (data: { waitingPlayers: string[]; position?: number }) => {
    WaitingPlayers.set(data.waitingPlayers);
    WaitingPlayerCount.set(data.waitingPlayers.length);
  });

  socket.on("lobby:timer", (data: { timeLeft: number; isActive: boolean }) => {
    timeLeft.set(data.timeLeft);
    timerActive.set(data.isActive);
    
    // Don't set gameOngoing based on timer alone, only on explicit game events
    if (!data.isActive && data.timeLeft !== 0) {
      gameOngoing.set(false);
    }
  });

  socket.on("game:start", () => {
    gameOngoing.set(true);
  });

  socket.on("game:end", () => {
    gameOngoing.set(false);
  });

  if (!socket.connected) {
    socket.connect();
  }
  
  onWindow('popstate', (e) => {
    if (isUserWaiting() && window.location.pathname !== '/') {
      e.preventDefault();
      navigate("/");
    }
  });
  
  onWindow('beforeunload', () => {
    const socket = getSocket();
    if (socket.connected) {
      socket.disconnect();
    }
  });
  
  updateGameStatus();
  updateWaitingList();
  updateTimer();

  return view;
};

export default LandingPage;