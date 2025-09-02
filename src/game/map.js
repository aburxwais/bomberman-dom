// this is just the actual map layout
import { COLS, ROWS } from './constants';
const map = [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 2],
    [2, 0, 2, 2, 2, 0, 2, 0, 2, 2, 0, 2, 0, 0, 2],
    [2, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 2],
    [2, 0, 2, 0, 0, 2, 1, 2, 2, 1, 0, 2, 0, 2, 2],
    [2, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 2, 1, 0, 2],
    [2, 0, 1, 2, 2, 2, 0, 0, 1, 0, 2, 2, 2, 1, 2],
    [2, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 2],
    [2, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0, 2, 0, 0, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    // [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
    // [2,0,0,0,0,0,1,0,0,2,0,0,1,0,0,1,1,0,0,2],
    // [2,0,2,2,2,0,2,0,2,2,0,2,0,0,0,2,0,2,0,2],
    // [2,1,0,0,0,0,0,1,0,0,0,2,0,0,1,0,0,0,1,2],
    // [2,0,2,0,0,2,1,2,2,1,0,2,0,2,0,2,0,2,0,2],
    // [2,0,0,1,0,0,0,0,0,1,0,2,1,0,0,0,0,0,0,2],
    // [2,0,1,2,2,2,0,0,1,0,2,2,2,1,2,0,2,0,0,2],
    // [2,0,0,1,0,0,1,0,0,0,0,0,0,0,1,0,0,1,0,2],
    // [2,0,0,0,0,0,2,0,0,1,0,2,0,0,0,0,0,0,0,2],
    // [2,0,2,2,1,2,2,2,0,2,0,2,1,2,2,1,2,2,0,2],
    // [2,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,2],
    // [2,0,2,0,2,0,2,0,2,2,2,2,0,2,0,2,0,2,0,2],
    // [2,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,0,0,2],
    // [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
];
if (map.length !== ROWS || map[0].length !== COLS) {
    throw new Error("Map dimensions do not match COLS/ROWS constants");
}
// below we are turning the 2d map above into a 1d array because it makes it easier to work with and faster to render
export const cells = new Array(COLS * ROWS);
export const idx = (x, y) => y * COLS + x;
for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
        cells[idx(x, y)] = map[y][x];
    }
}
export const getTile = (x, y) => cells[idx(x, y)]; // tells us which tile is at x:y
export const setTile = (x, y, t) => { cells[idx(x, y)] = t; }; //tells us to set a tile type at x:y
export const isSolid = (x, y) => {
    const t = getTile(x, y);
    return t === 1 || t === 2; // blocks + walls are solid
};
