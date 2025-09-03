// things like map size, tile size, etc...
// sizes in pixels

export const TILE_SIZE = 48; 

export const COLS = 17; 
export const ROWS = 12; 

export const MAP_WIDTH = COLS * TILE_SIZE; 
export const MAP_HEIGHT = ROWS * TILE_SIZE;


// player constants
export const PLAYER_SIZE = 58; 
export const PLAYER_SPEED = 120; // pixels per second
export const PLAYER_SIZE_OFFSET = (TILE_SIZE - PLAYER_SIZE) / 2; // to center player in tile


export const STEP = 1 / 60; // fixed time step of 1/60th of a second for game loop
