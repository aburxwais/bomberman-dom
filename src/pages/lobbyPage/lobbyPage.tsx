import { createSignal, onWindow, navigate } from "mini";
import { getSocket } from "../../lib/socket";
import ChatPanel from "../../components/chatPanel";
import LobbyGameArea from "../../components/lobbyGameArea";

const LobbyPage = () => {
  const Count = createSignal(1);
  const timerActive = createSignal(false);
  const timeLeft = createSignal(0);
  const gameOngoing = createSignal(false);

  // Create lobby game area
  const gameArea = LobbyGameArea();

  const view = (
    <div className="flex flex-col w-screen min-h-screen h-[100vh] px-6 py-6">
      <h1 className="mb-4 text-4xl text-white text-center w-full">
        AMONGUS-DOM LOBBY
      </h1>

      <div className="flex flex-row items-center justify-center gap-6 h-full">
        {/* Left section: Lobby info, timer, and game area */}
        <div className="flex flex-col items-center justify-center gap-6 text-white">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Players in Lobby</h2>
            <div className="text-xl mb-4">
              <b id="player-count">1</b> / 4
            </div>
          </div>

          <div className="timer-container text-center w-150" style={{ display: (timerActive.get() || gameOngoing.get()) ? 'block' : 'none' }}>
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

          {/* Game Area */}
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-lg font-semibold text-gray-300">Lobby Area</h3>
            <div className="text-sm text-gray-400 text-center mb-2">
              Move around while waiting! Use WASD or arrow keys.
            </div>
            {gameArea.container}
          </div>
        </div>

        {/* Right section: Chat panel */}
        {ChatPanel({ height: "576px", width: "320px" })}
      </div>
    </div>
  ) as HTMLElement;

  const rerenderCount = () => {
    const strong = view.querySelector("#player-count") as HTMLElement | null;
    if (strong) strong.textContent = String(Count.get());
  };
  Count.subscribe(rerenderCount);


  const rerenderTimer = () => {
    const timerContainer = view.querySelector(".timer-container") as HTMLElement | null;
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
  timerActive.subscribe(rerenderTimer);
  timeLeft.subscribe(rerenderTimer);
  gameOngoing.subscribe(rerenderTimer);

  const socket = getSocket();

  socket.on("lobby:counter", (p: { count: number; waitingCount: number }) => {
    Count.set(p.count);
  });


  socket.on("lobby:timer", (p: { timeLeft: number; isActive: boolean }) => {
    timeLeft.set(p.timeLeft);
    timerActive.set(p.isActive);
    
    // When timer becomes inactive, prepare for game start or end
    if (!p.isActive) {
      if (p.timeLeft <= 0) {
        // Timer finished - game should be starting soon
        timerActive.set(false);
      }
    }
  });

  socket.on("game:start", () => {
    gameOngoing.set(true);
    timerActive.set(false);
    gameArea.cleanup();
    navigate("/game");
  });

  socket.on("lobby:promoted", () => {
    gameOngoing.set(false);
  });

  socket.on("game:end", () => {
    gameOngoing.set(false);
  });

  

  onWindow('beforeunload', () => {
    if (socket.connected) {
      socket.disconnect();
    }
    gameArea.cleanup();
  });

  rerenderCount();
  rerenderTimer();

  return view;
};

export default LobbyPage;