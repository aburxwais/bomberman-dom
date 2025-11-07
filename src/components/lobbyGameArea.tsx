import { on, initEvents } from "mini";
import { STEP } from "../game/constants";
import { getSprite } from "../game/sprites";
import { LobbyManager } from "../game/lobby";
import {
  createFloorLayer,
  createSolidLayer,
  renderBombs,
} from "../game/lobby/lobbyRenderer";
import {
  LOBBY_COLS,
  LOBBY_ROWS,
  LOBBY_TILE_SIZE,
} from "../game/lobby/lobbyMap";
import type { LobbyPlayer } from "../types/lobby";
import { playSound, stopSound } from "../utils/sounds"; // Add this import

// Lobby game area constants
const LOBBY_WIDTH = LOBBY_COLS * LOBBY_TILE_SIZE;
const LOBBY_HEIGHT = LOBBY_ROWS * LOBBY_TILE_SIZE;

const LobbyGameArea = () => {
  const lobbyManager = new LobbyManager();

  // Track walking sound state
  let walkingSoundPlaying = false;

  // Create the lobby game area container
  const container = (
    <div
      className="relative bg-gray-800 border border-gray-600 rounded-lg overflow-hidden"
      style={{
        width: `${LOBBY_WIDTH}px`,
        height: `${LOBBY_HEIGHT}px`,
        outline: "none",
      }}
      id="lobby-game-area"
    />
  ) as HTMLElement;

  // Create player layer
  const playerLayer = (<div className="absolute inset-0" />) as HTMLElement;

  // Create bomb layer
  const bombLayer = (<div className="absolute inset-0" />) as HTMLElement;

  // Add layers to container
  const floorLayer = createFloorLayer();
  const solidLayer = createSolidLayer();
  container.append(floorLayer, solidLayer, bombLayer, playerLayer);

  // Player elements map
  const playerElements = new Map<string, HTMLElement>();

  // Create player element
  function createPlayerElement(player: LobbyPlayer): HTMLElement {
    const playerSize = lobbyManager.getLobbyPlayerSize();
    const url = getSprite(player.skin, player.facing);

    const holder = (
      <div
        className="absolute will-change-transform"
        style={{
          width: `${playerSize}px`,
          height: `${playerSize}px`,
          imageRendering: "pixelated",
        }}
      >
        <img
          className="w-full h-full"
          src={url || ""}
          alt="player"
          style={{
            objectFit: "contain",
            imageRendering: "pixelated",
          }}
        />
        <div
          className={`absolute -top-5 left-1/2 transform -translate-x-1/2 text-xs ${
            player.id == lobbyManager.myId.get()
              ? "text-green-500"
              : "text-white"
          } bg-black/60 px-1 rounded whitespace-nowrap`}
        >
          {player.id == lobbyManager.myId.get() ? ` you` : player.username}
        </div>
      </div>
    ) as HTMLElement;

    playerLayer.appendChild(holder);
    playerElements.set(player.id, holder);

    return holder;
  }

  // Render players
  function renderPlayers() {
    const renderPlayersData = lobbyManager.lobbyPlayers.get();

    // Remove disconnected players
    for (const [id, element] of playerElements) {
      if (!renderPlayersData[id]) {
        element.remove();
        playerElements.delete(id);
      }
    }

    // Update/create players
    for (const player of Object.values(renderPlayersData)) {
      const element =
        playerElements.get(player.id) ?? createPlayerElement(player);

      // Update position with rounded values for smoother rendering
      const x = Math.round(player.position.x);
      const y = Math.round(player.position.y);
      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      // Update sprite with conditional update to avoid unnecessary DOM changes
      const sprite = element.firstElementChild as HTMLImageElement;
      const isMoving =
        Math.abs(player.velocity.x) + Math.abs(player.velocity.y) > 0;
      const url = getSprite(player.skin, player.facing, {
        isRunning: isMoving,
        frame: player.animFrame,
        // hasBomb: false, // Always false to prevent skin disappearing
      });
      if (url && sprite.src !== url) {
        sprite.src = url;
      }
    }
  }

  // Set up document-level event listeners using mini framework
  on("keydown", "body", lobbyManager.handleKeyDown);
  on("keyup", "body", lobbyManager.handleKeyUp);

  // Initialize mini events
  initEvents(document);

  // Game loop for local player movement and rendering
  let lastTime = 0;
  let animationId: number;

  const gameLoop = (currentTime: number) => {
    const deltaTime = Math.min((currentTime - lastTime) / 1000, STEP * 2);
    lastTime = currentTime;

    const players = lobbyManager.lobbyPlayers.get();
    const myId = lobbyManager.myId.get();
    const me = players[myId];

    if (me) {
      // Update local player using game-like movement system
      const updated = lobbyManager.updateLobbyPlayer(me, deltaTime);
      Object.assign(me, updated);

      // Handle walking sound for local player in lobby
      const isMoving = Math.abs(me.velocity.x) + Math.abs(me.velocity.y) > 0;
      
      if (isMoving && !walkingSoundPlaying) {
        playSound("walking", { volume: 0.5, loop: true }); // Lower volume for lobby
        walkingSoundPlaying = true;
      } else if (!isMoving && walkingSoundPlaying) {
        stopSound("walking");
        walkingSoundPlaying = false;
      }
    }

    // Update other players with client-side prediction for smooth movement
    for (const player of Object.values(players)) {
      if (player.id !== myId && player.velocity) {
        // Apply velocity to other players for smooth interpolation
        const speed = Math.sqrt(
          player.velocity.x ** 2 + player.velocity.y ** 2
        );
        if (speed > 0) {
          // Apply the same collision resolution as used for local player
          const newPos = lobbyManager.resolveLobbyCollision(
            player.position,
            player.velocity.x,
            player.velocity.y,
            deltaTime
          );

          player.position.x = newPos.x;
          player.position.y = newPos.y;
        }
      }
    }

    // Update all player animations
    lobbyManager.updatePlayerAnimations(deltaTime);

    renderPlayers();
    renderBombs(bombLayer, lobbyManager.lobbyBombs.get());
    animationId = requestAnimationFrame(gameLoop);
  };

  // Start game loop
  animationId = requestAnimationFrame(gameLoop);

  // Cleanup on unmount
  const cleanup = () => {
    cancelAnimationFrame(animationId);
    // Stop walking sound on cleanup
    if (walkingSoundPlaying) {
      stopSound("walking");
      walkingSoundPlaying = false;
    }
    // Clean up lobby manager socket listeners to prevent conflicts with game
    lobbyManager.cleanup();
    // Event listeners are automatically cleaned up by mini framework
  };

  // Subscribe to player and bomb changes for rendering
  lobbyManager.lobbyPlayers.subscribe(renderPlayers);
  lobbyManager.lobbyBombs.subscribe(() =>
    renderBombs(bombLayer, lobbyManager.lobbyBombs.get())
  );

  return { container, cleanup };
};

export default LobbyGameArea;