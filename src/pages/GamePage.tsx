import { COLS, ROWS, TILE_SIZE } from "../game/constants";
import { getTile } from "../game/map";
import { textures } from "../game/textures";

const GamePage = () => {
  const container = (
    <div
      id="game-container"
      className="flex flex-col w-screen min-h-screen h-[100vh] bg-gray-800 px-6 py-6"
    >
      <h1 className="mb-4 text-4xl text-white text-center w-full">AMONGUS-DOM</h1>
    </div>
  ) as HTMLElement;


  const contentRow = (
    <div className="flex flex-row items-center justify-center gap-6 h-full" />
  ) as HTMLElement;


  const gameShell = ( // contains the game itself if we wanna move it around
    <div id="game-shell" className="" />
  ) as HTMLElement;

  const root = (
    <div
      className="relative select-none"
      style={{
        width: `${COLS * TILE_SIZE}px`,
        height: `${ROWS * TILE_SIZE}px`,
      }}
    />
  ) as HTMLElement;

  const floorLayer = (<div className="absolute inset-0" />) as HTMLElement; // always draw floor below everything else
  const solidLayer = (<div className="absolute inset-0" />) as HTMLElement; // blocks & walls only

  // below we have 2 for loops to draw the map so that when a solid block is broken the floor is still visible below it

  // draw floor in EVERY cell 
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      floorLayer.appendChild(
        (
          <div
            className="absolute"
            style={{
              left: `${x * TILE_SIZE}px`,
              top: `${y * TILE_SIZE}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
              backgroundImage: `url(${textures[0]})`,   // floor for all tiles
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  // overlay solids
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const t = getTile(x, y);
      if (t === 0) continue; // floor already drawn below so skip it
      solidLayer.appendChild(
        (
          <div
            className="absolute"
            style={{
              left: `${x * TILE_SIZE}px`,
              top: `${y * TILE_SIZE}px`,
              width: `${TILE_SIZE}px`,
              height: `${TILE_SIZE}px`,
              backgroundImage: `url(${textures[t]})`,   // 1 or 2
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
            }}
          />
        ) as HTMLElement
      );
    }
  }

  root.append(floorLayer, solidLayer);
  gameShell.appendChild(root); // keep the full game inside the shell

  const chatPanel = ( // chat placeholder 
    <aside
      className="hidden md:flex flex-col bg-gray-900/60 border border-gray-700 rounded-lg w-[320px]"
      style={{ height: `${ROWS * TILE_SIZE}px` }} // match game height
    >
      <div className="px-3 py-2 border-b border-gray-700 text-white text-sm font-semibold">
        Live Chat (placeholder)
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 text-gray-300 text-sm">
        <div className="opacity-60">No messages yet…</div>
      </div>
      <div className="p-2 border-t border-gray-700">
        <input
          disabled
          className="w-full rounded bg-gray-800 text-gray-400 px-3 py-2 border border-gray-700"
          placeholder="Chat coming soon"
        />
      </div>
    </aside>
  ) as HTMLElement;

  
  contentRow.append(gameShell, chatPanel); // game + chat side by side

  // put row under the centered title
  container.appendChild(contentRow);

  return container; // <-- everything lives inside this
};

export default GamePage;
