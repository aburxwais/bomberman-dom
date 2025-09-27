import { getSprite } from "../game/sprites";
import { SKIN_IDS, Skin } from "../shared/skins";
import { Direction } from "../game/types";
import { LobbyManager } from "../game/lobby";
import { LobbyPlayer } from "../types/lobby";
import { getSocket } from "../lib/socket";

export const SkinSelection = () => {
  const lobbyManager = new LobbyManager();
  const socket = getSocket();

  const container = (
    <div className="pt-2 rounded-lg text-white w-fit"></div>
  ) as HTMLElement;

  const selectSkin = (skin: string) => {
    const players = Object.values(lobbyManager.lobbyPlayers.get());
    const me = players.find(
      (p: LobbyPlayer) => p.id === lobbyManager.myId.get()
    );

    if (!me) return;

    // checking if it's already taken by someone else
    const takenByOther = players.some(
      (p) => p.skin === skin && p.id !== me.id
    );
    if (takenByOther) return;

    socket.emit("lobby:skinChange", { id: me.id, skin: skin as Skin });
  };

  const rerender = () => {
    container.innerHTML = ""; // clear

    const players = Object.values(lobbyManager.lobbyPlayers.get());
    const me = players.find(
      (p: LobbyPlayer) => p.id === lobbyManager.myId.get()
    );
    const takenSkins = new Set(players.map((p) => p.skin));

    const grid = (
      <div className="flex flex-wrap justify-center gap-4">
        {SKIN_IDS.map((skin) => {
          const isCurrent = me?.skin === skin;
          const isTaken = takenSkins.has(skin) && !isCurrent;

          return (
            <div
              className="flex flex-col items-center"
              onClick={() => selectSkin(skin)}
            >
              <div
                className={`w-14 h-14 skin-hover cursor-pointer bg-gray-500 rounded-full mb-2 flex items-center justify-center border-3 ${
                  isCurrent
                    ? "border-green-400 pointer-events-none"
                    : isTaken
                    ? "border-red-500 opacity-40 pointer-events-none"
                    : ""
                }`}
              >
                <img
                  src={getSprite(skin, Direction.Down)}
                  alt={skin}
                  className="w-full h-full rounded-full"
                />
              </div>
              <span className="text-[0.6em] text-green-500">
                {isCurrent ? "Current" : ""}
              </span>
            </div>
          );
        })}
      </div>
    ) as HTMLElement;

    container.appendChild(grid);
  };

  rerender(); // first render
  lobbyManager.lobbyPlayers.subscribe(rerender); // update when players change

  return container;
};
