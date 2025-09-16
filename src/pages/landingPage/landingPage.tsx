// src/pages/LandingPage.tsx
import { createSignal, navigate, onWindow } from "mini";
import { getSocket } from "../../lib/socket";
import { setUserWaiting, isUserWaiting } from "../../index";
import FallingSkins from "../../components/fallingSkins";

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
    const inputEl = document.getElementById(
      "username"
    ) as HTMLInputElement | null;
    const username = (inputEl?.value || Username.get()).trim();
    if (!username) return;

    Username.set(username);
    errorMessage.set("");
    isConnecting.set(true);
    isWaiting.set(false); // reset any stale waiting state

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
      isWaiting.set(false);
      return;
    }

    const socket = getSocket();

    // If already connected from status view, reset
    if (socket.connected) socket.disconnect();

    socket.auth = { username };

    socket.once(
      "auth:ok",
      (authData: {
        youId: string;
        nick: string;
        status: "active" | "waiting";
        position?: number;
      }) => {
        isConnecting.set(false);
        const usernameInput = document.getElementById(
          "username"
        ) as HTMLInputElement | null;
        if (usernameInput) usernameInput.value = "";
        Username.set("");

        if (authData.status === "active") {
          setUserWaiting(false);
          isWaiting.set(false);
          navigate("/lobby");
          socket.emit("chat", `${username} has joined the lobby`);
        } else {
          setUserWaiting(true);
          isWaiting.set(true);
          socket.emit(
            "chat",
            `${username} joined the waiting list (position ${authData.position})`
          );
          socket.on("lobby:promoted", () => {
            setUserWaiting(false);
            isWaiting.set(false);
            navigate("/lobby");
            socket.emit("chat", `${username} has been promoted to the lobby`);
          });
        }
      }
    );

    socket.once("auth:error", (message: string) => {
      isConnecting.set(false);
      isWaiting.set(false);
      errorMessage.set(message || "Unable to join");
      socket.disconnect();
    });

    socket.once("connect_error", () => {
      isConnecting.set(false);
      isWaiting.set(false);
      errorMessage.set("Connection failed. Please try again.");
      socket.disconnect();
    });

    socket.connect();
  };

  const view = (
    <div className="h-[100vh] flex items-center justify-end gap-30 relative">
      <div className="absolute top-0 left-[5%]">{FallingSkins()}</div>
      {/* Left column: title + form */}
      <div className="h-full z-10 flex flex-col items-center justify-center gap-18">
        <h1 className="text-7xl text-white">AMONGUS-DOM</h1>

        <form
          className="flex flex-col items-center justify-center gap-8"
          onSubmit={handleSubmit}
        >
          <div
            id="error-container"
            className="hidden bg-red-500 text-white p-3 rounded w-100 text-center"
          />

          <div
            id="timer-container"
            className="timer-container text-center w-150"
            style={{
              display:
                timerActive.get() || gameOngoing.get() ? "block" : "none",
            }}
          >
            {/* Filled by updateTimer() */}
          </div>

          <input
            type="text"
            id="username"
            autoComplete="off"
            placeholder="Enter nickname"
            className="border disabled:cursor-not-allowed outline-none text-white border-gray-300 p-4 rounded-lg w-150"
            maxLength={15}
            disabled={isConnecting.get()}
            onInput={(e) => Username.set((e.target as HTMLInputElement).value)}
          />

          <button id="join-btn" type="submit" className="button">
            <span id="join-btn-label">
              {isConnecting.get()
                ? "Connecting..."
                : isWaiting.get()
                ? "Waiting..."
                : "Join Game"}
            </span>
          </button>
        </form>
      </div>

      {/* Right column: status panel */}
      <div className="p-13 h-full text-white flex justify-center items-center">
        <div className="h-full p-6 m-6 bg-[rgba(11,21,30,0.45)] border border-gray-500 rounded-lg flex flex-col">
          <h1 className="text-xl mb-4 text-center">Game Status</h1>

          <div className="mb-4">
            <div className="mb-2">
              <h1>
                Active Players (<span id="active-count">0</span> / 4)
              </h1>
              <div
                id="no-active"
                className="text-gray-400 text-sm text-center py-2"
              >
                No active players
              </div>
            </div>
          </div>

          <div id="waiting-section" className="flex-1 overflow-hidden">
            <h1 className="mb-2">
              Waiting List (<span id="waiting-count">0</span>)
            </h1>
            <div
              id="waiting-list"
              className="space-y-1 overflow-y-auto h-full max-h-154 custom-scrollbar pr-2"
            >
              <div
                id="no-waiting"
                className="text-gray-400 text-sm text-center py-2"
              >
                No players waiting
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  ) as HTMLElement;

  // ---- reactive DOM updates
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
    const labelEl = view.querySelector("#join-btn-label") as HTMLElement | null;

    const connecting = isConnecting.get();
    const waiting = isWaiting.get();

    if (inputEl) inputEl.disabled = connecting || waiting;
    if (btnEl) btnEl.disabled = connecting || waiting;
    if (labelEl) {
      labelEl.textContent = connecting
        ? "Connecting..."
        : waiting
        ? "Waiting..."
        : "Join Game";
    }
  };
  isConnecting.subscribe(updateConnecting);
  isWaiting.subscribe(updateConnecting);

  const updateGameStatus = () => {
    const activeCountEl = view.querySelector(
      "#active-count"
    ) as HTMLElement | null;
    const waitingCountEl = view.querySelector(
      "#waiting-count"
    ) as HTMLElement | null;
    const noActiveEl = view.querySelector("#no-active") as HTMLElement | null;

    if (activeCountEl)
      activeCountEl.textContent = String(ActivePlayerCount.get());
    if (waitingCountEl)
      waitingCountEl.textContent = String(WaitingPlayerCount.get());
    if (noActiveEl) {
      noActiveEl.style.display = ActivePlayerCount.get() > 0 ? "none" : "block";
    }
  };
  ActivePlayerCount.subscribe(updateGameStatus);
  WaitingPlayerCount.subscribe(updateGameStatus);

  const updateWaitingList = () => {
    const listEl = view.querySelector("#waiting-list") as HTMLElement | null;
    const noWaitingEl = view.querySelector("#no-waiting") as HTMLElement | null;
    if (!listEl) return;

    const waitingPlayers = WaitingPlayers.get();

    // Clear previous (except placeholder)
    Array.from(listEl.children).forEach((child) => {
      if ((child as HTMLElement).id !== "no-waiting") child.remove();
    });

    if (waitingPlayers.length === 0) {
      if (noWaitingEl) noWaitingEl.style.display = "block";
    } else {
      if (noWaitingEl) noWaitingEl.style.display = "none";
      waitingPlayers.forEach((player, index) => {
        const playerDiv = (
          <div className="text-sm border-b border-gray-200 py-3">
            {index + 1}. {player}
          </div>
        ) as HTMLElement;
        listEl.appendChild(playerDiv);
      });
    }
  };
  WaitingPlayers.subscribe(updateWaitingList);

  const updateTimer = () => {
    const timerContainer = view.querySelector(
      "#timer-container"
    ) as HTMLElement | null;
    if (!timerContainer) return;

    const show = timerActive.get() || gameOngoing.get();
    timerContainer.style.display = show ? "block" : "none";

    if (!show) {
      timerContainer.innerHTML = "";
      return;
    }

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
  };
  timerActive.subscribe(updateTimer);
  timeLeft.subscribe(updateTimer);
  gameOngoing.subscribe(updateTimer);

  // WebSocket listeners for real-time updates
  const socket = getSocket();

  socket.on(
    "lobby:counter",
    (data: { count: number; waitingCount: number }) => {
      ActivePlayerCount.set(data.count);
      WaitingPlayerCount.set(data.waitingCount);
    }
  );

  socket.on(
    "lobby:waiting-list",
    (data: { waitingPlayers: string[]; position?: number }) => {
      WaitingPlayers.set(data.waitingPlayers);
      WaitingPlayerCount.set(data.waitingPlayers.length);
    }
  );

  socket.on("lobby:timer", (data: { timeLeft: number; isActive: boolean }) => {
    timeLeft.set(data.timeLeft);
    timerActive.set(data.isActive);

    // When timer becomes inactive, prepare for game start or end
    if (!data.isActive) {
      if (data.timeLeft <= 0) {
        // Timer finished - game should be starting soon
        timerActive.set(false);
      }
    }
  });

  socket.on("game:start", () => {
    gameOngoing.set(true);
    timerActive.set(false);
  });

  socket.on("game:end", () => {
    gameOngoing.set(false);
  });

  // Connect immediately for status updates
  if (!socket.connected) socket.connect();

  onWindow("popstate", (e) => {
    if (isUserWaiting() && window.location.pathname !== "/") {
      e.preventDefault();
      navigate("/");
    }
  });

  onWindow("beforeunload", () => {
    const s = getSocket();
    if (s.connected) s.disconnect();
  });

  // initial paint
  updateError();
  updateConnecting();
  updateGameStatus();
  updateWaitingList();
  updateTimer();

  return view;
};

export default LandingPage;
