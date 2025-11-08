// src/pages/layers.ts
import { COLS, ROWS, TILE_SIZE } from "../../game/constants";
import { getTile } from "../../game/map";
import { textures } from "../../game/textures";
import { getSprite, Skin } from "../../game/sprites";
import { Direction } from "../../game/types";
import type { Signal } from "src/core/state";

//  Create floor tiles
export function createFloorLayer(): HTMLElement {
  const floorTiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = (
        <div
          className="absolute inset-0"
          style={{
            left: `${x * TILE_SIZE}px`,
            top: `${y * TILE_SIZE}px`,
            width: `${TILE_SIZE}px`,
            height: `${TILE_SIZE}px`,
            backgroundImage: `url(${textures[0]})`,
            backgroundSize: "100% 100%",
            imageRendering: "pixelated",
          }}
        />
      ) as HTMLElement;
      floorTiles.push(tile);
    }
  }

  return <div className="absolute inset-0">{floorTiles}</div> as HTMLElement;
}

//  Create solid blocks (walls/crates)
export function createSolidLayer(): HTMLElement {
  const solidTiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = getTile(x, y);
      if (t === 0) continue;

      const tile = (
        <div
          className="absolute"
          data-tile={`${x},${y}`}
          style={{
            left: `${x * TILE_SIZE}px`,
            top: `${y * TILE_SIZE}px`,
            width: `${TILE_SIZE}px`,
            height: `${TILE_SIZE}px`,
            backgroundImage: `url(${textures[t]})`,
            backgroundSize: "100% 100%",
            imageRendering: "pixelated",
          }}
        />
      ) as HTMLElement;

      solidTiles.push(tile);
    }
  }

  return <div className="absolute inset-0">{solidTiles}</div> as HTMLElement;
}

//  Create player layer (empty container, filled later)
export function createPlayerLayer(): HTMLElement {
  return <div className="inset-0" /> as HTMLElement;
}

//  Create FPS display element (bottom-right)
export function createFpsElement(): HTMLElement {
  return (
    <div className="absolute top-2 left-2 text-green-400 text-xs font-mono z-50 bg-black/60 px-2 py-1 rounded">
      FPS: 0
    </div>
  ) as HTMLElement;
}

//  Create bomb/explosion layers
export function createBombLayer(): HTMLElement {
  return <div className="absolute inset-0" /> as HTMLElement;
}
export function createExplosionLayer(): HTMLElement {
  return <div className="absolute inset-0" /> as HTMLElement;
}

//  Kill feed (top-center)
export function createKillFeedLayer(): HTMLElement {
  return (
    <div
      id="killfeed"
      className="absolute bottom-2 left-2 z-50 flex flex-col items-center gap-1 pointer-events-none"
    />
  ) as HTMLElement;
}

//  Powerup layer
export function createPowerupLayer(): HTMLElement {
  return <div className="absolute inset-0" /> as HTMLElement;
}

//  Overlays
export function createRespawnOverlay(): HTMLElement {
  return (
    <div
      id="respawn-overlay"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1001,
        color: "#fff",
        fontSize: "2.5rem",
        fontWeight: "bold",
        flexDirection: "column",
      }}
    >
      <div>Respawning in..</div>
      <div id="respawn-timer" className="font-light">
        3s
      </div>
    </div>
  ) as HTMLElement;
}

export function createGameStartOverlay(
  gameStartTimerActive: Signal<boolean>,
  gameStartTimeLeft: Signal<number>
): HTMLElement {
  return (
    <div
      id="game-start-overlay"
      style={{
        display: gameStartTimerActive.get() ? "flex" : "none",
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.7)",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        color: "#fff",
        fontSize: "3rem",
        fontWeight: "bold",
        flexDirection: "column",
      }}
    >
      <div>Game starts in</div>
      <div>{gameStartTimeLeft.get()}s</div>
    </div>
  ) as HTMLElement;
}

export function createWinnerOverlay(
  username: string,
  skin: string,
  time: number
): HTMLElement {
  const spriteUrl = getSprite(skin as Skin, Direction.Down) ?? "";
  return (
    <div
      id="winner-overlay"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "rgba(0,0,0,0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1001,
        color: "#fff",
        fontSize: "2.5rem",
        fontWeight: "bold",
        flexDirection: "column",
      }}
    >
      <div className="flex items-center">
        <img src={spriteUrl} alt="Winner" className="w-30 h-30" />
        {username} is the winner!
      </div>
      <div className="text-[1em] m-[1em]">
        Returning to lobby in{" "}
        <span id="winner-timer" className="font-light">
          {time}s
        </span>
      </div>
    </div>
  ) as HTMLElement;
}

export function createNukeCountdownOverlay(
  username: string,
  timeLeft: number
): HTMLElement {
  return (
    <div
      id="nuke-countdown-overlay"
      style={{
        position: "absolute",
        inset: "0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1002,
        background:
          "radial-gradient(circle, rgba(255,0,0,0.3) 0%, rgba(0,0,0,0.7) 100%)",
        pointerEvents: "none",
        flexDirection: "column",
      }}
    >
      <div className="text-6xl font-bold text-red-500 mb-4 animate-pulse">
        ☢️ NUKE INCOMING ☢️
      </div>
      <div className="text-3xl text-white mb-2">
        Triggered by: {username}
      </div>
      <div id="nuke-timer" className="text-8xl font-bold text-red-400">
        {timeLeft}
      </div>
      <div className="text-2xl text-yellow-300 mt-4 animate-bounce">
        GET TO COVER!
      </div>
    </div>
  ) as HTMLElement;
}

