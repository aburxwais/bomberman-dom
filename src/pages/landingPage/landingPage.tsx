import { createSignal, navigate, onWindow } from "mini";
import { getSocket } from "../../lib/socket";
import { setUserWaiting, isUserWaiting } from "../../index";
import FallingSkins from "../../components/fallingSkins";
import {
  errorMessage,
  isConnecting,
  isWaiting,
  timerActive,
  gameOngoing,
  setupSocketListeners,
  subscribeToUpdates,
  initializeUpdates,
} from "../../game/landing";
import { playSound, registerSounds, stopSound } from "../../utils/sounds";

registerSounds({
  music: "/sounds/lobby_music.mp3",
});

const LandingPage = () => {
  const Username = createSignal("");
  let musicStarted = false;

  // Function to start music after user interaction
  const startMusic = () => {
    if (!musicStarted) {
      playSound("music", { loop: true, volume: 0.5 });
      musicStarted = true;
    }
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    
    // Start music on first user interaction
    startMusic();
    
    const inputEl = document.getElementById(
      "username"
    ) as HTMLInputElement | null;
    const username = (inputEl?.value || Username.get()).trim();
    if (!username) return;

    Username.set(username);
    errorMessage.set("");
    isConnecting.set(true);
    isWaiting.set(false);

    try {
      const HOSTING_IP = import.meta.env.VITE_HOSTING_IP || "localhost";
      const res = await fetch(`http://${HOSTING_IP}:8080/nickname`, {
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
          
          stopSound("music");
          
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
            
            stopSound("music");
            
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
    <div className="h-[100vh] flex items-center justify-end gap-20 relative">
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
            onInput={(e) => {
              Username.set((e.target as HTMLInputElement).value);
              // Start music on input interaction too
              startMusic();
            }}
            onFocus={startMusic} // Start music when input is focused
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
              <div id="active-players-list" className="space-y-2 mt-2"></div>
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

  setupSocketListeners();
  subscribeToUpdates(view);

  onWindow("popstate", (e) => {
    if (isUserWaiting() && window.location.pathname !== "/") {
      e.preventDefault();
      navigate("/");
    }
  });

  onWindow("beforeunload", () => {
    const s = getSocket();
    if (s.connected) s.disconnect();
    stopSound("music");
  });

  initializeUpdates(view);

  return view;
};

export default LandingPage;