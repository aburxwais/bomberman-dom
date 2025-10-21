import { createSignal, onWindow, navigate } from "mini";
import { getSocket } from "../../lib/socket";
import ChatPanel from "../../components/chatPanel";
import LobbyGameArea from "../../components/lobbyGameArea";
import LobbyHowToPlay from "../../components/lobbyHowToPlay";
import { SkinSelection } from "../../components/chooseSkin";
import { registerSounds, playSound } from "../../utils/sounds"; // Add this import

// Register sounds at the top
registerSounds({
  bombEx: "/sounds/bomb_explosion.mp3",
  lobbyJoin: "/sounds/lobby_join.mp3",
  walking: "/sounds/walking.mp3"
});

const LobbyPage = () => {
  const socket = getSocket();

  const Count = createSignal(1);
  const timerActive = createSignal(false);
  const timeLeft = createSignal(0);
  const gameOngoing = createSignal(false);

  const gameArea = LobbyGameArea();

  const view = (
    <div className="flex flex-col items-center w-screen min-h-screen h-[100vh] px-6 py-6">
      <h1 className="mb-4 text-4xl text-white text-center w-full">
        AMONGUS-DOM LOBBY
      </h1>

      <SkinSelection />

      <div className="flex flex-row items-center justify-center gap-6 h-full">
        {/* Left section: Game instructions and lobby area */}
        <LobbyHowToPlay />

        {/* Center section: Player count and game area */}
        <div className="flex flex-col items-center justify-center gap-6 text-white">
          <div
            className="timer-container text-center w-64"
            style={{
              display:
                timerActive.get() || gameOngoing.get() ? "block" : "none",
            }}
          >
            {gameOngoing.get() ? (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
                <div className="text-lg">Game in Progress</div>
                <div className="text-base text-green-600">
                  Players are currently in game
                </div>
              </div>
            ) : (
              <div className="bg-orange-100 border border-orange-400 text-orange-700 px-4 py-2 rounded">
                <div className="text-lg">Game starting in:</div>
                <div className="text-3xl text-orange-600 timer-display">
                  {timeLeft.get()}
                </div>
              </div>
            )}
          </div>

          {/* Game Area */}
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-lg text-gray-300">Practice Area</h3>
            {gameArea.container}
          </div>
        </div>

        {/* Right section: Chat panel */}
        <div className="flex flex-col items-center gap-4 text-white">
          <div className="text-xl text-center">
            <span id="player-count">1</span> / 4
          </div>
          {ChatPanel({ height: "435px", width: "320px" })}
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const rerenderCount = () => {
    const strong = view.querySelector("#player-count") as HTMLElement | null;
    if (strong) strong.textContent = String(Count.get());
  };
  Count.subscribe(rerenderCount);

  const rerenderTimer = () => {
    const timerContainer = view.querySelector(
      ".timer-container"
    ) as HTMLElement | null;
    if (timerContainer) {
      const shouldShow = timerActive.get() || gameOngoing.get();
      timerContainer.style.display = shouldShow ? "block" : "none";

      if (shouldShow) {
        if (gameOngoing.get()) {
          timerContainer.innerHTML = `
            <div class="bg-green-100 border border-green-400 text-green-700 py-2 rounded">
              <div class="text-lg">Game in Progress</div>
              <div class="text-base text-green-600">Players are currently in game</div>
            </div>
          `;
        } else {
          timerContainer.innerHTML = `
            <div class="bg-orange-100 border border-orange-400 text-orange-700 py-2 rounded">
              <div class="text-lg">Game starting in:</div>
              <div class="text-3xl text-orange-600 timer-display">${timeLeft.get()}</div>
            </div>
          `;
        }
      }
    }
  };
  timerActive.subscribe(rerenderTimer);
  timeLeft.subscribe(rerenderTimer);
  gameOngoing.subscribe(rerenderTimer);

  socket.on("lobby:counter", (p: { count: number; waitingCount: number }) => {
    const previousCount = Count.get();
    Count.set(p.count);
    
    // Play sound when a new player joins (count increases)
    if (p.count > previousCount) {
      playSound("lobbyJoin", { volume: 0.5 });
    }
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

  onWindow("beforeunload", () => {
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