// this is just the actual map layout
import {COLS, ROWS } from './constants';

export type Tile = 0 | 1 | 2  // 0 = empty, 1 = destructible wall, 2 = wall 

const map: Tile[][] = [


    // [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
    // [2,0,0,0,0,0,1,0,0,2,0,0,1,0,2],
    // [2,0,2,2,2,0,2,0,2,2,0,2,0,0,2],
    // [2,1,0,0,0,0,0,1,0,0,0,2,0,0,2],
    // [2,0,2,0,0,2,1,2,2,1,0,2,0,2,2],
    // [2,0,0,1,0,0,0,0,0,1,0,2,1,0,2],
    // [2,0,1,2,2,2,0,0,1,0,2,2,2,1,2],
    // [2,0,0,1,0,0,1,0,0,0,0,0,0,0,2],
    // [2,0,0,0,0,0,2,0,0,1,0,2,0,0,2],
    // [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],

    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
    [2,0,0,0,0,0,0,1,0,0,0,2,0,0,2,0,2],
    [2,0,2,0,0,2,1,2,2,1,0,2,0,2,0,0,2],
    [2,1,0,1,0,0,0,0,0,1,0,2,1,0,0,0,2],
    [2,0,1,2,2,2,0,0,1,0,2,2,2,1,2,0,2],
    [2,0,0,1,0,0,1,0,0,0,0,0,0,0,1,0,2],
    [2,0,0,0,0,0,2,0,0,1,0,2,0,0,0,0,2],
    [2,0,2,2,1,2,2,2,0,2,0,2,1,2,2,1,2],
    [2,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,2],
    [2,0,2,0,2,0,2,0,2,2,2,2,0,2,0,2,2],
    [2,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,2],
    [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
  
  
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
export const setTile = (x: number, y: number, t: Tile) => { cells[idx(x, y)] = t; }; //tells us to set a tile type at x:y

export const isSolid = (x: number, y: number) => { // is this tile solid (a wall or block)?
    const t = getTile(x, y);
    return t === 1 || t === 2; // blocks + walls are solid
  };


export function destroyTile(x: number, y: number) { // destroy a tile at x:y (if it's destructible)
    setTile(x, y, 0); // set to floor (we already made every tile have a floor before rendering the blocks anyways)
} 




