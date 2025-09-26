import { getSprite } from "../game/sprites";
import { SKIN_IDS } from "../shared/skins";
import { Direction } from "../game/types";
import { LobbyManager } from "../game/lobby";
import { LobbyPlayer } from "../types/lobby";

export const SkinSelection = () => {
  const lobbyManager = new LobbyManager();
  const container = (
    <div className="pt-2 rounded-lg text-white w-fit"></div>
  ) as HTMLElement;

  const rerender = () => {
    container.innerHTML = ""; // clear

    const players = Object.values(lobbyManager.lobbyPlayers.get());
    const me = players.find((p: LobbyPlayer) => p.id === lobbyManager.myId.get()); // find myself
    const takenSkins = new Set(players.map((p) => p.skin));

    const grid = (
      <div className="flex flex-wrap justify-center gap-4">
        {SKIN_IDS.map((skin) => {
          const isCurrent = me?.skin === skin;
          const isTaken = takenSkins.has(skin) && !isCurrent;

          return (
            <div
              className={`flex flex-col items-center ${
                isCurrent
                  ? "text-green-400 font-bold"
                  : isTaken
                  ? "opacity-40 pointer-events-none"
                  : ""
              }`}
            >
              <div
                className="w-13 h-13 bg-gray-500 rounded-full mb-2"
                style={{
                  backgroundImage: `url(/skins/${skin}.png)`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <img
                  src={getSprite(skin, Direction.Down)}
                  alt={skin}
                  className="w-full h-full rounded-full"
                />
              </div>
              <span className="text-sm">
                {isCurrent ? "Current" : skin === "defaultRed" ? "Red" : skin}
              </span>
            </div>
          );
        })}
      </div>
    ) as HTMLElement;

    container.appendChild(grid);
  };

  rerender(); // first render
  lobbyManager.lobbyPlayers.subscribe(rerender); // re-render on updates

  return container;
};
