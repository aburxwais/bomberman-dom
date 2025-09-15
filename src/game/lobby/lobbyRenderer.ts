import { textures, bombTextures, explosionTextures } from "../textures";
import { getLobbyTile, LOBBY_COLS, LOBBY_ROWS, LOBBY_TILE_SIZE } from "./lobbyMap";
import { bombState } from "../bomb";
import type { LobbyBomb } from "../../types/lobby";

export function createFloorLayer(): HTMLElement {
  const floorLayer = document.createElement("div");
  floorLayer.className = "absolute inset-0";

  for (let y = 0; y < LOBBY_ROWS; y++) {
    for (let x = 0; x < LOBBY_COLS; x++) {
      const tile = document.createElement("div");
      tile.className = "absolute";
      tile.style.left = `${x * LOBBY_TILE_SIZE}px`;
      tile.style.top = `${y * LOBBY_TILE_SIZE}px`;
      tile.style.width = `${LOBBY_TILE_SIZE}px`;
      tile.style.height = `${LOBBY_TILE_SIZE}px`;
      tile.style.backgroundImage = `url(${textures[0]})`;
      tile.style.backgroundSize = "100% 100%";
      tile.style.imageRendering = "pixelated";
      floorLayer.appendChild(tile);
    }
  }

  return floorLayer;
}

export function createSolidLayer(): HTMLElement {
  const solidLayer = document.createElement("div");
  solidLayer.className = "absolute inset-0";
  solidLayer.id = "lobby-solid-layer";
  renderSolidLayer(solidLayer);
  return solidLayer;
}

export function renderSolidLayer(solidLayer?: HTMLElement) {
  const layer = solidLayer || document.getElementById("lobby-solid-layer");
  if (!layer) return;
  
  layer.innerHTML = "";

  for (let y = 0; y < LOBBY_ROWS; y++) {
    for (let x = 0; x < LOBBY_COLS; x++) {
      const t = getLobbyTile(x, y);
      if (t === 0) continue;

      const el = document.createElement("div");
      el.className = "absolute";
      el.style.left = `${x * LOBBY_TILE_SIZE}px`;
      el.style.top = `${y * LOBBY_TILE_SIZE}px`;
      el.style.width = `${LOBBY_TILE_SIZE}px`;
      el.style.height = `${LOBBY_TILE_SIZE}px`;
      el.style.backgroundImage = `url(${textures[t as keyof typeof textures]})`;
      el.style.backgroundSize = "100% 100%";
      el.style.imageRendering = "pixelated";
      el.dataset.tileX = x.toString();
      el.dataset.tileY = y.toString();
      layer.appendChild(el);
    }
  }
}

export function renderBombs(bombLayer: HTMLElement, bombs: Record<string, LobbyBomb>) {
  if (!bombLayer) return;
  bombLayer.innerHTML = "";

  const bombSize = 32; // Smaller for lobby
  const offset = (LOBBY_TILE_SIZE - bombSize) / 2;

  for (const bomb of Object.values(bombs)) {
    const el = document.createElement("div");
    el.className = "absolute";
    el.style.left = `${bomb.x * LOBBY_TILE_SIZE + offset}px`;
    el.style.top = `${bomb.y * LOBBY_TILE_SIZE + offset}px`;
    el.style.width = `${bombSize}px`;
    el.style.height = `${bombSize}px`;
    el.style.backgroundSize = "contain";
    el.style.backgroundRepeat = "no-repeat";
    el.style.imageRendering = "pixelated";
    el.style.zIndex = "10";

    if (bomb.state === bombState.Planted) {
      // Animate bomb
      const elapsed = Date.now() - bomb.placedAt;
      const frame = Math.floor((elapsed / 200) % 3); // 200ms per frame
      const frameKey = `frame${frame}` as keyof typeof bombTextures;
      el.style.backgroundImage = `url(${bombTextures[frameKey]})`;
    } else if (bomb.state === bombState.Exploding) {
      // Show explosion center
      el.style.backgroundImage = `url(${explosionTextures.center})`;
      el.style.width = `${LOBBY_TILE_SIZE}px`;
      el.style.height = `${LOBBY_TILE_SIZE}px`;
      el.style.left = `${bomb.x * LOBBY_TILE_SIZE}px`;
      el.style.top = `${bomb.y * LOBBY_TILE_SIZE}px`;
      
      // Add explosion flames in all directions
      const dirs = [
        { dx: 0, dy: -1 }, // up
        { dx: 1, dy: 0 },  // right
        { dx: 0, dy: 1 },  // down
        { dx: -1, dy: 0 }, // left
      ];
      
      for (const { dx, dy } of dirs) {
        for (let step = 1; step <= bomb.range; step++) {
          const tx = bomb.x + dx * step;
          const ty = bomb.y + dy * step;
          
          const tile = getLobbyTile(tx, ty);
          if (tile === 2) break; // hit wall, stop
          
          const flameEl = document.createElement("div");
          flameEl.className = "absolute";
          flameEl.style.left = `${tx * LOBBY_TILE_SIZE}px`;
          flameEl.style.top = `${ty * LOBBY_TILE_SIZE}px`;
          flameEl.style.width = `${LOBBY_TILE_SIZE}px`;
          flameEl.style.height = `${LOBBY_TILE_SIZE}px`;
          flameEl.style.backgroundImage = `url(${explosionTextures.center})`;
          flameEl.style.backgroundSize = "contain";
          flameEl.style.backgroundRepeat = "no-repeat";
          flameEl.style.imageRendering = "pixelated";
          flameEl.style.zIndex = "15";
          bombLayer.appendChild(flameEl);
          
          if (tile === 1) break; // hit destructible block, stop
        }
      }
    }

    bombLayer.appendChild(el);
  }
}