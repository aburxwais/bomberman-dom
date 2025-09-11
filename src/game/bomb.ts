

export enum bombState {
    Planted = "planted",     // just planted, waiting to explode
    Exploding = "exploding", // in the process of exploding (show explosion animation)
    Exploded = "exploded",  // finished exploding, can be removed
}

export interface Bomb {
    id: string;
    ownerId: string;

    x: number;
    y: number;

    placedAt: number; // timestamp in ms
    explodeAt: number; // timestamp in ms

    range: number; // how far the explosion reaches, in case of powerups this is not a fixed number
    state: bombState;

    chainTriggered: boolean // In classic Bomberman, bombs can trigger other bombs in their explosion range, meaning instead of waiting for their timer to run out, they explode immediately when hit by another bomb's explosion.
}

export function createBomb(
    ownerId: string,
    x: number,
    y: number,
    range: number,
    overrides: Partial<Bomb> = {} // allow customizing fuse, state, etc for flexibility
  ): Bomb {
    const now = Date.now();
  
    const bomb: Bomb = {
      id: `bomb-${ownerId}-${now}`,
      ownerId,
      x,
      y,
      placedAt: now,
      explodeAt: now + 3000, // default 3s fuse
      range,
      state: bombState.Planted,
      chainTriggered: false,
      ...overrides, 
    };
  
    return bomb;
  }
  