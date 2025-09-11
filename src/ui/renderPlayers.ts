import { TILE_SIZE, PLAYER_SIZE } from "../game/constants";
import type { Player } from "../game/player";
import { getSprite } from "../game/sprites";

const playerElements = new Map<string, HTMLElement>();

function createPlayerElement(p: Player, layer: HTMLElement): HTMLElement {
  const holder = document.createElement("div");
  holder.className = "absolute will-change-transform";
  holder.style.width = `${PLAYER_SIZE}px`;
  holder.style.height = `${PLAYER_SIZE}px`;
  holder.style.imageRendering = "pixelated";

  const sprite = document.createElement("div");
  sprite.className = "w-full h-full";
  holder.appendChild(sprite);
  layer.appendChild(holder);

  playerElements.set(p.id, holder);
  return holder;
}

function removePlayerElements(currentPlayers: Record<string, Player>) {
  for (const [id, el] of playerElements) {
    if (!currentPlayers[id]) {
      el.remove();
      playerElements.delete(id);
    }
  }
}

/**
 * Pure renderer: reads player state and draws DOM.
 * All animation timing is handled in loop.ts (step()).
 */
export function renderPlayers(players: Record<string, Player>, layer: HTMLElement) {
  for (const id in players) {
    const p = players[id];
    const holder = playerElements.get(id) ?? createPlayerElement(p, layer);

    // Position player
    const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
    holder.style.transform = `translate3d(${Math.round(
      p.position.x + offset
    )}px, ${Math.round(p.position.y + offset)}px, 0)`;

    const sprite = holder.firstElementChild as HTMLElement;

    if (Math.abs(p.velocity.x) + Math.abs(p.velocity.y) > 0) {
      // running animation (frame index comes from state)
      sprite.style.backgroundImage = `url("${getSprite(p.skin, p.facing, {
        isRunning: true,
        frame: p.animFrame,
      })}")`;
    } else {
      // idle (with or without bomb)
      sprite.style.backgroundImage = `url("${getSprite(p.skin, p.facing, {
        hasBomb: p.hasBomb,
        isRunning: false,
      })}")`;
    }

    sprite.style.backgroundSize = "contain";
    sprite.style.backgroundRepeat = "no-repeat";
  }

  removePlayerElements(players);
}
