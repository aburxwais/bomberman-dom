import { Direction } from "./types";
// import type { Skin } from "../shared/skins";

export type Skin = "rick" | "bat" | "defaultRed" | "viking";

const SPRITE_SETS: Record<Skin, Record<Direction, string>> = {
  rick: {
    [Direction.Right]: "/assets/skins/rick/rick-right.svg",
    [Direction.Left]:  "/assets/skins/rick/rick-left.svg",
    [Direction.Down]:  "/assets/skins/rick/rick-down.svg",
    [Direction.Up]:    "/assets/skins/rick/rick-up.svg",
  },
  bat: {
    [Direction.Right]: "/assets/skins/bat/batman-right.svg",
    [Direction.Left]:  "/assets/skins/bat/batman-left.svg",
    [Direction.Down]:  "/assets/skins/bat/batman-down.svg",
    [Direction.Up]:    "/assets/skins/bat/batman-up.svg",
  },
  defaultRed: {
    [Direction.Right]: "/assets/skins/default/red-right.svg",
    [Direction.Left]:  "/assets/skins/default/red-left.svg",
    [Direction.Down]:  "/assets/skins/default/red-down.svg",
    [Direction.Up]:    "/assets/skins/default/red-up.svg",
  },
  viking: {
    [Direction.Right]: "/assets/skins/viking/viking-right.svg",
    [Direction.Left]:  "/assets/skins/viking/viking-left.svg",
    [Direction.Down]:  "/assets/skins/viking/viking-down.svg",
    [Direction.Up]:    "/assets/skins/viking/viking-up.svg",
  }
};

// Return the URL for a given skin+direction (fallback to default if unknown)
export function getSprite(skin: Skin, dir: Direction): string {
  const set = SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed
  return set[dir];
}

// (Optional) if you still want the whole map for a skin:
export function getSpritesForSkin(skin: Skin): Record<Direction, string> {
  return SPRITE_SETS[skin] ?? SPRITE_SETS.defaultRed
}
