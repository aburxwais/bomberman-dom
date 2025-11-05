
export type Vec2 = { x: number; y: number }; // 2D vector for positions and movements

export enum Direction { // we use enum here so we can refer to directions by name instead of string
    Up = "up",
    Down = "down",
    Left = "left",
    Right = "right",
}

export type Time = { // we need this to track time between frames for smooth movement
    now: number; // current time in ms
    dt: number;  // delta time since last frame in ms
    fixedStep: number; // fixed time step for physics updates in ms
}

export type killFeedEntry = {
    id: string;
    killerId: string;
    killerSkin: string;
    victimId: string;
    victimSkin: string;
    isElimination: boolean; // true if final life
    at: number; // timestamp of the kill so we can auto-remove

}

export type PlayerMoveData = {
    id: string;
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    facing?: Direction | number;
  };