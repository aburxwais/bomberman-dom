// layers.ts
import { COLS, ROWS, TILE_SIZE } from "../../game/constants"
import { getTile } from "../../game/map";
import { textures } from "../../game/textures";

//  Create floor tiles
export function createFloorLayer(): HTMLElement {
  const floorLayer = document.createElement("div");
  floorLayer.className = "absolute inset-0";

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      floorLayer.appendChild(
        Object.assign(document.createElement("div"), {
          className: "absolute",
          style: `
            left:${x * TILE_SIZE}px;
            top:${y * TILE_SIZE}px;
            width:${TILE_SIZE}px;
            height:${TILE_SIZE}px;
            background-image:url(${textures[0]});
            background-size:100% 100%;
            image-rendering:pixelated;
          `,
        })
      );
    }
  }

  return floorLayer;
}

//  Create solid blocks (walls/crates)
export function createSolidLayer(): HTMLElement {
  const solidLayer = document.createElement("div");
  solidLayer.className = "absolute inset-0";

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = getTile(x, y);
      if (t === 0) continue;

      const el = document.createElement("div");
      el.className = "absolute";
      el.style.left = `${x * TILE_SIZE}px`;
      el.style.top = `${y * TILE_SIZE}px`;
      el.style.width = `${TILE_SIZE}px`;
      el.style.height = `${TILE_SIZE}px`;
      el.style.backgroundImage = `url(${textures[t]})`;
      el.style.backgroundSize = "100% 100%";
      el.style.imageRendering = "pixelated";

      el.dataset.tile = `${x},${y}`; // add a tag to identify this tile later (for when we need to remove it)

      solidLayer.appendChild(el);
    }
  }

  return solidLayer;
}

//  Create player layer (empty container, filled later by players.ts)
export function createPlayerLayer(): HTMLElement {
  const playerLayer = document.createElement("div");
  playerLayer.className = "absolute inset-0";
  return playerLayer;
}

//  Create FPS display element
export function createFpsElement(): HTMLElement {
  const fpsEl = document.createElement("div");
  fpsEl.className =
    "absolute bottom-2 right-2 text-green-400 text-xs font-mono z-50 bg-black/60 px-2 py-1 rounded";
  fpsEl.textContent = "FPS: 0";
  return fpsEl;
}

export function createBombLayer(): HTMLElement {
    const bombLayer = document.createElement("div");
    bombLayer.className = "absolute inset-0";
    return bombLayer;
}

export function createExplosionLayer(): HTMLElement {
    const explosionLayer = document.createElement("div");
    explosionLayer.className = "absolute inset-0";
    return explosionLayer;
  }
  
  export function createKillFeedLayer(): HTMLElement {
    const killFeedLayer = document.createElement("div");
    killFeedLayer.id = "killfeed";
    killFeedLayer.className = "absolute top-2 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1 pointer-events-none";
    return killFeedLayer;
  }