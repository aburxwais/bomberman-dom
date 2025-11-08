import type { Tile } from "./map";

export const textures: Record<Tile, string> = {
  0: "/assets/floor.svg",
  1: "/assets/block.svg",
  2: "/assets/wall.svg",
  3: "/assets/floor.svg",
};
export const bombTextures = {
  frame1: "/assets/bomb/bomb-f1.svg",
  frame2: "/assets/bomb/bomb-f2.svg",
  frame3: "/assets/bomb/bomb-f3.svg",
};

export const explosionTextures = {
  center: "/assets/bomb/explosion-center.svg",
  horizontal: "/assets/bomb/explosion-horizontal.svg",
  vertical: "/assets/bomb/explosion-vertical.svg",
  endUp: "/assets/bomb/explosion-end-up.svg",
  endDown: "/assets/bomb/explosion-end-down.svg",
  endLeft: "/assets/bomb/explosion-end-left.svg",
  endRight: "/assets/bomb/explosion-end-right.svg",
};

export const powerupTextures = {
  extraBomb: "/assets/powerups/extraBomb.svg",
  extraRange: "/assets/powerups/extraRange.svg",
  speed: "/assets/powerups/speed.svg",
  extraLife: "/assets/powerups/extraLife.svg",
  detonator: "/assets/powerups/detonator.svg",
  passBomb: "/assets/powerups/passBomb.svg",
  invincible: "/assets/powerups/invincible.svg",
  nuke: "/assets/powerups/nuke.svg",
} as const;

export function getPowerupTexture(type: keyof typeof powerupTextures): string {
  return powerupTextures[type];
}
