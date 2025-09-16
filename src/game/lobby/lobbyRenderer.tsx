import { textures, bombTextures, explosionTextures } from "../textures";
import { getLobbyTile, LOBBY_COLS, LOBBY_ROWS, LOBBY_TILE_SIZE } from "./lobbyMap";
import { bombState } from "../bomb";
import type { LobbyBomb } from "../../types/lobby";

export function createFloorLayer(): HTMLElement {
  const floorLayer = (
    <div className="absolute inset-0" />
  ) as HTMLElement;

  for (let y = 0; y < LOBBY_ROWS; y++) {
    for (let x = 0; x < LOBBY_COLS; x++) {
      const tile = (
        <div
          className="absolute"
          style={{
            left: `${x * LOBBY_TILE_SIZE}px`,
            top: `${y * LOBBY_TILE_SIZE}px`,
            width: `${LOBBY_TILE_SIZE}px`,
            height: `${LOBBY_TILE_SIZE}px`,
            backgroundImage: `url(${textures[0]})`,
            backgroundSize: "100% 100%",
            imageRendering: "pixelated",
          }}
        />
      ) as HTMLElement;
      floorLayer.appendChild(tile);
    }
  }

  return floorLayer;
}

export function createSolidLayer(): HTMLElement {
  const solidLayer = (
    <div className="absolute inset-0" id="lobby-solid-layer" />
  ) as HTMLElement;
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

      const el = (
        <div
          className="absolute"
          style={{
            left: `${x * LOBBY_TILE_SIZE}px`,
            top: `${y * LOBBY_TILE_SIZE}px`,
            width: `${LOBBY_TILE_SIZE}px`,
            height: `${LOBBY_TILE_SIZE}px`,
            backgroundImage: `url(${textures[t as keyof typeof textures]})`,
            backgroundSize: "100% 100%",
            imageRendering: "pixelated",
          }}
          data-tile-x={x.toString()}
          data-tile-y={y.toString()}
        />
      ) as HTMLElement;
      layer.appendChild(el);
    }
  }
}

function renderExplosionTile(
  layer: HTMLElement,
  x: number,
  y: number,
  texture: string
) {
  // Same as main game's renderExplosionTile function but using JSX
  const el = (
    <div
      className="absolute"
      style={{
        left: `${x * LOBBY_TILE_SIZE}px`,
        top: `${y * LOBBY_TILE_SIZE}px`,
        width: `${LOBBY_TILE_SIZE}px`,
        height: `${LOBBY_TILE_SIZE}px`,
        backgroundImage: `url(${texture})`,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        imageRendering: "pixelated",
      }}
    />
  ) as HTMLElement;
  layer.appendChild(el);
}

export function renderBombs(bombLayer: HTMLElement, bombs: Record<string, LobbyBomb>) {
  if (!bombLayer) return;
  bombLayer.innerHTML = "";

  const bombSize = 32; // Keep original lobby size
  const offset = (LOBBY_TILE_SIZE - bombSize) / 2;

  for (const bomb of Object.values(bombs)) {
    const el = (
      <div
        className="absolute"
        style={{
          left: `${bomb.x * LOBBY_TILE_SIZE + offset}px`,
          top: `${bomb.y * LOBBY_TILE_SIZE + offset}px`,
          width: `${bombSize}px`,
          height: `${bombSize}px`,
          imageRendering: "pixelated",
        }}
      />
    ) as HTMLElement;

    if (bomb.state === bombState.Planted) {
      // Use same animation logic as main game
      const progress = (Date.now() - bomb.placedAt) / (bomb.explodeAt - bomb.placedAt);

      let frame = 1;
      if (progress > 0.66) frame = 3;
      else if (progress > 0.33) frame = 2;

      const frameKey = `frame${frame}` as keyof typeof bombTextures;
      el.style.backgroundImage = `url(${bombTextures[frameKey]})`;
      el.style.backgroundSize = "cover";
      el.style.backgroundPosition = "center";
      el.style.backgroundRepeat = "no-repeat";
    } else if (bomb.state === bombState.Exploding) {
      // Use exact same explosion rendering as main game
      
      // center
      renderExplosionTile(bombLayer, bomb.x, bomb.y, explosionTextures.center);

      // 4 directions - exact same structure as main game
      const directions = [
        {
          dx: 0,
          dy: -1,
          body: explosionTextures.vertical,
          end: explosionTextures.endUp,
        }, // up
        {
          dx: 0,
          dy: 1,
          body: explosionTextures.vertical,
          end: explosionTextures.endDown,
        }, // down
        {
          dx: -1,
          dy: 0,
          body: explosionTextures.horizontal,
          end: explosionTextures.endLeft,
        }, // left
        {
          dx: 1,
          dy: 0,
          body: explosionTextures.horizontal,
          end: explosionTextures.endRight,
        }, // right
      ];

      for (const { dx, dy, body, end } of directions) {
        for (let step = 1; step <= bomb.range; step++) {
          const tx = bomb.x + dx * step;
          const ty = bomb.y + dy * step;

          const tile = getLobbyTile(tx, ty);
          if (tile === 2) break; // solid wall

          const isEnd = step === bomb.range || getLobbyTile(tx + dx, ty + dy) === 2;
          const texture = isEnd ? end : body;
          
          renderExplosionTile(bombLayer, tx, ty, texture);

          if (tile === 1) break; // destructible wall
        }
      }
    }

    bombLayer.appendChild(el);
  }
}