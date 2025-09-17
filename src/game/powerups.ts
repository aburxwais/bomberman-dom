import { gamePlayers, powerupItems } from "../../server/gameState";
import type {PlayerState, PowerupItem} from "../../server/gameState";

export function applyPowerup(player: PlayerState, powerup: PowerupItem["type"]) {
    switch (powerup) {
        case "extraBomb":
            player.extraBomb = true;
            break;
      case "extraRange":
            player.extraRange = true;
            break;
        case "speed":
            player.speedUntil = Date.now() + 5000; // 5 seconds of speed boost
            break;
        case "extraLife":
          player.lives = Math.min(player.lives + 1, 3);
            break;
        case "detonator":
            player.detonator = true;
            break;
        case "passWall":
            player.passWall = true;
            break;
        case "passBomb":
            player.passBomb = true;
            break;
    }
}

export function checkPowerupPickup(playerId: string, tilex: number, tiley: number) {
    const powerup = Array.from(powerupItems.values()).find(p => p.x === tilex && p.y === tiley); // check which powerup is on this tile if there is one
    if (!powerup) return null; // no powerup here

    const player = gamePlayers.get(playerId);
    if (!player) return null; // should never happen but just in case

    applyPowerup(player, powerup.type);
    powerupItems.delete(powerup.id); // remove the powerup from the game state

    return { id: playerId, type: powerup.type}

};

export function resetPowerups(player: PlayerState) {
    player.extraBomb = false;
    player.extraRange = false;
    player.speedUntil = 0;
    player.extraLife = false;
    player.detonator = false;
    player.passWall = false;
    player.passBomb = false;
}

export function removeExpiredPowerups() {
    const now = Date.now();
    
}