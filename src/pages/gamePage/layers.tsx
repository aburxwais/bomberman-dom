// layers.ts
import { COLS, ROWS, TILE_SIZE } from "../../game/constants"
import { getTile } from "../../game/map";
import { textures } from "../../game/textures";

//  Create floor tiles
export function createFloorLayer(): HTMLElement {
  const floorTiles = [];
  
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const tile = (
        <div 
          className="absolute"
          style={{
            left: `${x * TILE_SIZE}px`,
            top: `${y * TILE_SIZE}px`,
            width: `${TILE_SIZE}px`,
            height: `${TILE_SIZE}px`,
            backgroundImage: `url(${textures[0]})`,
            backgroundSize: '100% 100%',
            imageRendering: 'pixelated'
          }}
        />
      ) as HTMLElement;
      
      floorTiles.push(tile);
    }
  }

  const floorLayer = (
    <div className="absolute inset-0">
      {floorTiles}
    </div>
  ) as HTMLElement;

  return floorLayer;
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
            backgroundSize: '100% 100%',
            imageRendering: 'pixelated'
          }}
        />
      ) as HTMLElement;

      solidTiles.push(tile);
    }
  }

  const solidLayer = (
    <div className="absolute inset-0">
      {solidTiles}
    </div>
  ) as HTMLElement;

  return solidLayer;
}

//  Create player layer (empty container, filled later by players.ts)
export function createPlayerLayer(): HTMLElement {
  const playerLayer = (
    <div className="absolute inset-0" />
  ) as HTMLElement;
  
  return playerLayer;
}

//  Create FPS display element
export function createFpsElement(): HTMLElement {
  const fpsEl = (
    <div className="absolute bottom-2 right-2 text-green-400 text-xs font-mono z-50 bg-black/60 px-2 py-1 rounded">
      FPS: 0
    </div>
  ) as HTMLElement;
  
  return fpsEl;
}

export function createBombLayer(): HTMLElement {
  const bombLayer = (
    <div className="absolute inset-0" />
  ) as HTMLElement;
  
  return bombLayer;
}

export function createExplosionLayer(): HTMLElement {
  const explosionLayer = (
    <div className="absolute inset-0" />
  ) as HTMLElement;
  
  return explosionLayer;
}

export function createKillFeedLayer(): HTMLElement {
  const killFeedLayer = (
    <div 
      id="killfeed" 
      className="absolute top-2 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1 pointer-events-none"
    />
  ) as HTMLElement;
  
  return killFeedLayer;
}

export function createPowerupLayer(): HTMLElement {
  const powerupLayer = (
    <div className="absolute inset-0" />
  ) as HTMLElement;

  return powerupLayer;
}