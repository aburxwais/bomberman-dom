// src/game/sprites.ts

import { Direction } from "./types";

export type Skin = "rick" | "bat" | "defaultRed" | "viking" | "walt" | "jason" | "solaire";

type SpriteSet = {
  idle: Record<Direction, string>;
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

  walt: {
    idle: {
      [Direction.Right]: "/assets/skins/walt/idle/walt-idle-right.svg",
      [Direction.Left]:  "/assets/skins/walt/idle/walt-idle-left.svg",
      [Direction.Down]:  "/assets/skins/walt/idle/walt-idle-down.svg",
      [Direction.Up]:    "/assets/skins/walt/idle/walt-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/walt/run/walt-run-right-f1.svg",
        "/assets/skins/walt/run/walt-run-right-f2.svg",
        "/assets/skins/walt/run/walt-run-right-f3.svg",
        "/assets/skins/walt/run/walt-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/walt/run/walt-run-left-f1.svg",
        "/assets/skins/walt/run/walt-run-left-f2.svg",
        "/assets/skins/walt/run/walt-run-left-f3.svg",
        "/assets/skins/walt/run/walt-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/walt/run/walt-run-down-f1.svg",
        "/assets/skins/walt/run/walt-run-down-f2.svg",
        "/assets/skins/walt/run/walt-run-down-f3.svg",
        "/assets/skins/walt/run/walt-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/walt/run/walt-run-up-f1.svg",
        "/assets/skins/walt/run/walt-run-up-f2.svg",
        "/assets/skins/walt/run/walt-run-up-f3.svg",
        "/assets/skins/walt/run/walt-run-up-f4.svg",
      ],
    },
  },

  jason: {
    idle: {
      [Direction.Right]: "/assets/skins/jason/idle/jason-idle-right.svg",
      [Direction.Left]:  "/assets/skins/jason/idle/jason-idle-left.svg",
      [Direction.Down]:  "/assets/skins/jason/idle/jason-idle-down.svg",
      [Direction.Up]:    "/assets/skins/jason/idle/jason-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/jason/run/jason-run-right-f1.svg",
        "/assets/skins/jason/run/jason-run-right-f2.svg",
        "/assets/skins/jason/run/jason-run-right-f3.svg",
        "/assets/skins/jason/run/jason-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/jason/run/jason-run-left-f1.svg",
        "/assets/skins/jason/run/jason-run-left-f2.svg",
        "/assets/skins/jason/run/jason-run-left-f3.svg",
        "/assets/skins/jason/run/jason-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/jason/run/jason-run-down-f1.svg",
        "/assets/skins/jason/run/jason-run-down-f2.svg",
        "/assets/skins/jason/run/jason-run-down-f3.svg",
        "/assets/skins/jason/run/jason-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/jason/run/jason-run-up-f1.svg",
        "/assets/skins/jason/run/jason-run-up-f2.svg",
        "/assets/skins/jason/run/jason-run-up-f3.svg",
        "/assets/skins/jason/run/jason-run-up-f4.svg",
      ],
    },
  },

  solaire: {
    idle: {
      [Direction.Right]: "/assets/skins/solaire/idle/solaire-idle-right.svg",
      [Direction.Left]:  "/assets/skins/solaire/idle/solaire-idle-left.svg",
      [Direction.Down]:  "/assets/skins/solaire/idle/solaire-idle-down.svg",
      [Direction.Up]:    "/assets/skins/solaire/idle/solaire-idle-up.svg",
    },
    run: {
      [Direction.Right]: [
        "/assets/skins/solaire/run/solaire-run-right-f1.svg",
        "/assets/skins/solaire/run/solaire-run-right-f2.svg",
        "/assets/skins/solaire/run/solaire-run-right-f3.svg",
        "/assets/skins/solaire/run/solaire-run-right-f4.svg",
      ],
      [Direction.Left]: [
        "/assets/skins/solaire/run/solaire-run-left-f1.svg",
        "/assets/skins/solaire/run/solaire-run-left-f2.svg",
        "/assets/skins/solaire/run/solaire-run-left-f3.svg",
        "/assets/skins/solaire/run/solaire-run-left-f4.svg",
      ],
      [Direction.Down]: [
        "/assets/skins/solaire/run/solaire-run-down-f1.svg",
        "/assets/skins/solaire/run/solaire-run-down-f2.svg",
        "/assets/skins/solaire/run/solaire-run-down-f3.svg",
        "/assets/skins/solaire/run/solaire-run-down-f4.svg",
      ],
      [Direction.Up]: [
        "/assets/skins/solaire/run/solaire-run-up-f1.svg",
        "/assets/skins/solaire/run/solaire-run-up-f2.svg",
        "/assets/skins/solaire/run/solaire-run-up-f3.svg",
        "/assets/skins/solaire/run/solaire-run-up-f4.svg",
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
  opts?: { isRunning?: boolean; frame?: number }
): string {
  const set = SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed;
  const { isRunning = false, frame = 0 } = opts ?? {};

  if (isRunning) {
    const frames = set.run[dir];
    return frames[frame % frames.length] ?? "";
  } else {
    return set.idle[dir];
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

  for (const dir of Object.values(Direction)) {
    urls.push(set.idle[dir]);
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