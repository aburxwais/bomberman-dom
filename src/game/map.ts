// this is just the actual map layout
import { COLS, ROWS } from "./constants";

export type Tile = 0 | 1 | 2 | 3; // 0 = empty, 1 = destructible wall, 2 = wall, 3 = safe spawn zone

const map: Tile[][] = [
  [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  [2, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 2],
  [2, 3, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 3, 2],
  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2],
  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2],
  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  [2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2],
  [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
  [2, 3, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 0, 2, 3, 2],
  [2, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 2],
  [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
];

if (map.length !== ROWS || map[0].length !== COLS) {
  throw new Error("Map dimensions do not match COLS/ROWS constants");
}

// below we are turning the 2d map above into a 1d array because it makes it easier to work with and faster to render

export const cells: Tile[] = new Array(COLS * ROWS) as Tile[];

export const idx = (x: number, y: number) => y * COLS + x;

for (let y = 0; y < ROWS; y++) {
  for (let x = 0; x < COLS; x++) {
    cells[idx(x, y)] = map[y][x];
  }
}

export const getTile = (x: number, y: number): Tile => cells[idx(x, y)]; // tells us which tile is at x:y
export const setTile = (x: number, y: number, t: Tile) => {
  cells[idx(x, y)] = t;
}; //tells us to set a tile type at x:y

export const isSolid = (x: number, y: number) => {
  // is this tile solid (a wall or block)?
  const t = getTile(x, y);
  return t === 1 || t === 2; // blocks + walls are solid
};

export function destroyTile(x: number, y: number) {
  // destroy a tile at x:y (if it's destructible)
  setTile(x, y, 0); // set to floor (we already made every tile have a floor before rendering the blocks anyways)
}

export function resetMap() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      cells[idx(x, y)] = map[y][x];
    }
  }
}

// Count current destructible tiles on the map
export function countDestructibleTiles(): number {
  let count = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (getTile(x, y) === 1) {
        count++;
      }
    }
  }
  return count;
}

// Track destroyed tile locations so they can respawn
const destroyedTiles = new Set<string>();

function tileToKey(x: number, y: number): string {
  return `${x},${y}`;
}

function keyToTile(key: string): { x: number; y: number } {
  const [x, y] = key.split(",").map(Number);
  return { x, y };
}

// Record that a tile was destroyed at this location
export function recordDestroyedTile(x: number, y: number) {
  destroyedTiles.add(tileToKey(x, y));
}

// Spawn a single destructible tile at a location where a tile was previously destroyed
export function spawnRandomDestructibleTile(): { x: number; y: number } | null {
  if (destroyedTiles.size === 0) {
    return null; // No destroyed tiles to respawn
  }

  // Pick a random destroyed tile location
  const tiles = Array.from(destroyedTiles);
  const randomIndex = Math.floor(Math.random() * tiles.length);
  const tileKey = tiles[randomIndex];
  const { x, y } = keyToTile(tileKey);

  // Check if the tile is still empty (hasn't been filled by something else)
  if (getTile(x, y) === 0) {
    // Place the destructible wall
    setTile(x, y, 1);
    // Remove from destroyed tiles set since it's been respawned
    destroyedTiles.delete(tileKey);
    return { x, y };
  } else {
    // If the tile is no longer empty, remove it from the destroyed set and try another
    destroyedTiles.delete(tileKey);
    // Recursively try again with remaining destroyed tiles
    return spawnRandomDestructibleTile();
  }
}

// Randomly place destructible walls on the map
// playerPositions: array of {x, y} in TILE coordinates to avoid spawning on
// powerupPositions: array of {x, y} in TILE coordinates to avoid spawning on
export function randomizeDestructibleWalls(
  count: number,
  playerPositions?: { x: number; y: number }[],
  powerupPositions?: { x: number; y: number }[]
) {
  // Create a set of occupied tile positions for quick lookup
  const occupiedTiles = new Set<string>();

  if (playerPositions) {
    playerPositions.forEach(({ x, y }) => {
      occupiedTiles.add(tileToKey(x, y));
    });
  }

  if (powerupPositions) {
    powerupPositions.forEach(({ x, y }) => {
      occupiedTiles.add(tileToKey(x, y));
    });
  }

  // Find all empty tile positions that are not occupied by players or powerups
  const emptyTiles: { x: number; y: number }[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (getTile(x, y) === 0 && !occupiedTiles.has(tileToKey(x, y))) {
        emptyTiles.push({ x, y });
      }
    }
  }

  // Shuffle emptyTiles
  for (let i = emptyTiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [emptyTiles[i], emptyTiles[j]] = [emptyTiles[j], emptyTiles[i]];
  }

  // Place destructible walls in the first `count` empty tiles
  const spawned: { x: number; y: number }[] = [];
  for (let i = 0; i < Math.min(count, emptyTiles.length); i++) {
    const { x, y } = emptyTiles[i];
    setTile(x, y, 1);
    spawned.push({ x, y });
  }

  return spawned;
}

export function getRandomSafeTiles(count: number): Array<{x:number, y:number}> {
  const safeTiles: Array<{ x: number; y: number }> = [];
  

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (getTile(x, y) === 0) { // empty tile = safe for nuke
        safeTiles.push({ x, y });
      }
    }
  }
  for (let i = safeTiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [safeTiles[i], safeTiles[j]] = [safeTiles[j], safeTiles[i]];
  }
  return safeTiles.slice(0, Math.min(count, safeTiles.length));
}