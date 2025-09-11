// src/game/sprites.ts

/* Heavily changing this to accomodate different states of players
1. new skin for when character is in moving state (all directions)
2. new skin for when character is idle and has bomb (basically u have a max amount of bombs u can place at once then a timer until the bomb explodes, so im just gonna make a skin with and without bomb)
3. We could add a skin for when player has bomb and is moving but im thinking we can just use the moving skin for that state as well to keep it simple
*/

/* Below i kept four frames for the running state even though we are only using 2 frames for now
This is to keep it consistent and allow for easy addition of more frames in the future if we want to make the running animation smoother
*/

import { Direction } from "./types";

export type Skin = "rick" | "bat" | "defaultRed" | "viking";
type SpriteSet = {
  idle: Record<Direction, string>;
  idleBomb: Record<Direction, string>;
  run: Record<Direction, string[]>;
};

const SPRITE_SETS: Record<Skin, SpriteSet> = {
  defaultRed: {
    idle: {
      [Direction.Right]: "/assets/skins/default/idle/red-idle-right.svg",
      [Direction.Left]:  "/assets/skins/default/idle/red-idle-left.svg",
      [Direction.Down]:  "/assets/skins/default/idle/red-idle-down.svg",
      [Direction.Up]:    "/assets/skins/default/idle/red-idle-up.svg",
    },
    idleBomb: {
      [Direction.Right]: "/assets/skins/default/bomb/red-bomb-idle-right.svg",
      [Direction.Left]:  "/assets/skins/default/bomb/red-bomb-idle-left.svg",
      [Direction.Down]:  "/assets/skins/default/bomb/red-bomb-idle-down.svg",
      [Direction.Up]:    "/assets/skins/default/bomb/red-bomb-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/default/run/red-run-right-f1.svg",
        "/assets/skins/default/run/red-run-right-f2.svg",
        "/assets/skins/default/run/red-run-right-f3.svg",
        "/assets/skins/default/run/red-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/default/run/red-run-left-f1.svg",
        "/assets/skins/default/run/red-run-left-f2.svg",
        "/assets/skins/default/run/red-run-left-f3.svg",
        "/assets/skins/default/run/red-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/default/run/red-run-down-f1.svg",
        "/assets/skins/default/run/red-run-down-f2.svg",
        "/assets/skins/default/run/red-run-down-f3.svg",
        "/assets/skins/default/run/red-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/default/run/red-run-up-f1.svg",
        "/assets/skins/default/run/red-run-up-f2.svg",
        "/assets/skins/default/run/red-run-up-f3.svg",
        "/assets/skins/default/run/red-run-up-f4.svg",
      ],
    },
  },

  rick: {
    idle: {
      [Direction.Right]: "/assets/skins/rick/idle/rick-idle-right.svg",
      [Direction.Left]:  "/assets/skins/rick/idle/rick-idle-left.svg",
      [Direction.Down]:  "/assets/skins/rick/idle/rick-idle-down.svg",
      [Direction.Up]:    "/assets/skins/rick/idle/rick-idle-up.svg",
    },
    idleBomb: {
      [Direction.Right]: "/assets/skins/rick/bomb/rick-bomb-idle-right.svg",
      [Direction.Left]:  "/assets/skins/rick/bomb/rick-bomb-idle-left.svg",
      [Direction.Down]:  "/assets/skins/rick/bomb/rick-bomb-idle-down.svg",
      [Direction.Up]:    "/assets/skins/rick/bomb/rick-bomb-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/rick/run/rick-run-right-f1.svg",
        "/assets/skins/rick/run/rick-run-right-f2.svg",
        "/assets/skins/rick/run/rick-run-right-f3.svg",
        "/assets/skins/rick/run/rick-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/rick/run/rick-run-left-f1.svg",
        "/assets/skins/rick/run/rick-run-left-f2.svg",
        "/assets/skins/rick/run/rick-run-left-f3.svg",
        "/assets/skins/rick/run/rick-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/rick/run/rick-run-down-f1.svg",
        "/assets/skins/rick/run/rick-run-down-f2.svg",
        "/assets/skins/rick/run/rick-run-down-f3.svg",
        "/assets/skins/rick/run/rick-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/rick/run/rick-run-up-f1.svg",
        "/assets/skins/rick/run/rick-run-up-f2.svg",
        "/assets/skins/rick/run/rick-run-up-f3.svg",
        "/assets/skins/rick/run/rick-run-up-f4.svg",
      ],
    },
  },

  bat: {
    idle: {
      [Direction.Right]: "/assets/skins/bat/idle/batman-idle-right.svg",
      [Direction.Left]:  "/assets/skins/bat/idle/batman-idle-left.svg",
      [Direction.Down]:  "/assets/skins/bat/idle/batman-idle-down.svg",
      [Direction.Up]:    "/assets/skins/bat/idle/batman-idle-up.svg",
    },
    idleBomb: {
      [Direction.Right]: "/assets/skins/bat/bomb/batman-bomb-idle-right.svg",
      [Direction.Left]:  "/assets/skins/bat/bomb/batman-bomb-idle-left.svg",
      [Direction.Down]:  "/assets/skins/bat/bomb/batman-bomb-idle-down.svg",
      [Direction.Up]:    "/assets/skins/bat/bomb/batman-bomb-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/bat/run/batman-run-right-f1.svg",
        "/assets/skins/bat/run/batman-run-right-f2.svg",
        "/assets/skins/bat/run/batman-run-right-f3.svg",
        "/assets/skins/bat/run/batman-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/bat/run/batman-run-left-f1.svg",
        "/assets/skins/bat/run/batman-run-left-f2.svg",
        "/assets/skins/bat/run/batman-run-left-f3.svg",
        "/assets/skins/bat/run/batman-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/bat/run/batman-run-down-f1.svg",
        "/assets/skins/bat/run/batman-run-down-f2.svg",
        "/assets/skins/bat/run/batman-run-down-f3.svg",
        "/assets/skins/bat/run/batman-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/bat/run/batman-run-up-f1.svg",
        "/assets/skins/bat/run/batman-run-up-f2.svg",
        "/assets/skins/bat/run/batman-run-up-f3.svg",
        "/assets/skins/bat/run/batman-run-up-f4.svg",
      ],
    },
  },

  viking: {
    idle: {
      [Direction.Right]: "/assets/skins/viking/idle/viking-idle-right.svg",
      [Direction.Left]:  "/assets/skins/viking/idle/viking-idle-left.svg",
      [Direction.Down]:  "/assets/skins/viking/idle/viking-idle-down.svg",
      [Direction.Up]:    "/assets/skins/viking/idle/viking-idle-up.svg",
    },
    idleBomb: {
      [Direction.Right]: "/assets/skins/viking/bomb/viking-bomb-idle-right.svg",
      [Direction.Left]:  "/assets/skins/viking/bomb/viking-bomb-idle-left.svg",
      [Direction.Down]:  "/assets/skins/viking/bomb/viking-bomb-idle-down.svg",
      [Direction.Up]:    "/assets/skins/viking/bomb/viking-bomb-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/viking/run/viking-run-right-f1.svg",
        "/assets/skins/viking/run/viking-run-right-f2.svg",
        "/assets/skins/viking/run/viking-run-right-f3.svg",
        "/assets/skins/viking/run/viking-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/viking/run/viking-run-left-f1.svg",
        "/assets/skins/viking/run/viking-run-left-f2.svg",
        "/assets/skins/viking/run/viking-run-left-f3.svg",
        "/assets/skins/viking/run/viking-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/viking/run/viking-run-down-f1.svg",
        "/assets/skins/viking/run/viking-run-down-f2.svg",
        "/assets/skins/viking/run/viking-run-down-f3.svg",
        "/assets/skins/viking/run/viking-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/viking/run/viking-run-up-f1.svg",
        "/assets/skins/viking/run/viking-run-up-f2.svg",
        "/assets/skins/viking/run/viking-run-up-f3.svg",
        "/assets/skins/viking/run/viking-run-up-f4.svg",
      ],
    },
  },
};

export default SPRITE_SETS;

/**
 * Get the correct sprite for a player
 */
export function getSprite(
  skin: Skin,
  dir: Direction,
  opts?: { hasBomb?: boolean; isRunning?: boolean; frame?: number }
): string {
  const set = SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed;
  const { hasBomb = false, isRunning = false, frame = 0 } = opts ?? {};

  if (isRunning) {
    // Ignore bomb while running
    const frames = set.run[dir];
    return frames[frame % frames.length] ?? "";
  } else {
    return hasBomb ? set.idleBomb[dir] : set.idle[dir];
  }
}

/**
 * Get all sprite sets for a skin (useful for preloading).
 */
export function getSpritesForSkin(skin: Skin): SpriteSet {
  return SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed;
}

export function getAllSpriteUrlsForSkin(skin: Skin): string[] {
  const set = SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed;
  const urls: string[] = [];

  // idle
  for (const dir of Object.values(Direction)) {
    urls.push(set.idle[dir]);
    urls.push(set.idleBomb[dir]);
    urls.push(...set.run[dir]);
  }

  return urls.filter(Boolean);
}

export function preloadSprites(skins: Skin[] = Object.keys(SPRITE_SETS) as Skin[]) {
  const seen = new Set<string>();

  for (const skin of skins) {
    for (const url of getAllSpriteUrlsForSkin(skin)) {
      if (!url || seen.has(url)) continue;
      seen.add(url);

      const img = new Image();
      img.src = url;
    }
  }
}