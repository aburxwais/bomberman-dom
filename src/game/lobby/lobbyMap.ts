// Lobby map utilities and constants
export const LOBBY_COLS = 12;
export const LOBBY_ROWS = 8;
export const LOBBY_TILE_SIZE = 40;

// Fixed lobby map layout (0 = floor, 1 = destructible block, 2 = wall)
const SHARED_LOBBY_MAP = [
  [2,2,2,2,2,2,2,2,2,2,2,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,1,0,0,1,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,2,2,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,2],
  [2,2,2,2,2,2,2,2,2,2,2,2],
];

// Create a mutable copy for tile destruction
const LOBBY_MAP_STATE: number[][] = SHARED_LOBBY_MAP.map(row => [...row]);

export function getLobbyTile(x: number, y: number): number {
  if (x < 0 || y < 0 || x >= LOBBY_COLS || y >= LOBBY_ROWS) return 2; // wall
  return LOBBY_MAP_STATE[y][x];
}

export function setLobbyTile(x: number, y: number, tile: number) {
  if (x < 0 || y < 0 || x >= LOBBY_COLS || y >= LOBBY_ROWS) return;
  LOBBY_MAP_STATE[y][x] = tile;
}

export function destroyLobbyTile(x: number, y: number): boolean {
  if (getLobbyTile(x, y) === 1) { // only destroy destructible blocks
    setLobbyTile(x, y, 0); // set to floor
    return true;
  }
  return false;
}

export function respawnLobbyTile(x: number, y: number): boolean {
  if (SHARED_LOBBY_MAP[y] && SHARED_LOBBY_MAP[y][x] === 1) { // original was destructible
    setLobbyTile(x, y, 1); // respawn the block
    return true;
  }
  return false;
}

export function isLobbySolid(x: number, y: number): boolean {
  const tile = getLobbyTile(x, y);
  return tile === 1 || tile === 2;
}