import { createSignal } from "mini";
import { ALL_SKINS, Skin } from "../shared/skins";
import { getSprite } from "../game/sprites";
import { Direction } from "../game/types";

interface FallingSkin {
  id: number;
  skin: string;
  x: number;
  y: number;
  rotation: number;
  speed: number;
  rotationSpeed: number;
}

const FallingSkins = () => {
  const skins = createSignal<FallingSkin[]>([]);
  let nextId = 0;

  const containerHeight = window.innerHeight;
  const containerWidth = 320; // Match the w-80 (20rem = 320px) container width

  const createSkin = (): FallingSkin => {
    const randomSkin = ALL_SKINS[Math.floor(Math.random() * ALL_SKINS.length)];
    return {
      id: nextId++,
      skin: randomSkin,
      x: Math.random() * (containerWidth - 40), // Spread across full width
      y: -50, // Start above the viewport
      rotation: Math.random() * 360,
      speed: 1.5 + Math.random() * 1.5, // Slower speed between 0.8-2.3
      rotationSpeed: (Math.random() - 0.5) * 4, // Slower rotation speed
    };
  };

  const updateSkins = () => {
    const currentSkins = skins.get();
    const updatedSkins = currentSkins
      .map((skin: FallingSkin) => ({
        ...skin,
        y: skin.y + skin.speed,
        rotation: skin.rotation + skin.rotationSpeed,
      }))
      .filter((skin: FallingSkin) => skin.y < containerHeight + 50); // Remove skins that have fallen off screen
    
    skins.set(updatedSkins);
  };

  const spawnSkin = () => {
    const currentSkins = skins.get();
    skins.set([...currentSkins, createSkin()]);
    
    // Schedule next spawn at random interval (0.2-1.5 seconds) - more frequent
    const nextSpawnDelay = 200 + Math.random() * 1300;
    setTimeout(spawnSkin, nextSpawnDelay);
  };

  const animate = () => {
    updateSkins();
    requestAnimationFrame(animate);
  };

  // Start the animation and spawning
  animate();
  spawnSkin();

  const view = (
    <div className="absolute top-0 left-0 w-80 h-screen pointer-events-none overflow-hidden">
      {skins.get().map((skin: FallingSkin) => {
        const spriteUrl = getSprite(skin.skin as Skin, Direction.Down, { isRunning: false, frame: 0 });
        return (
          <div
            key={skin.id}
            className="absolute w-10 h-10"
            style={{
              left: `${skin.x}px`,
              top: `${skin.y}px`,
              transform: `rotate(${skin.rotation}deg)`,
              transition: 'none',
            }}
          >
            <img
              src={spriteUrl}
              alt={`${skin.skin} character`}
              className="w-full h-full object-contain"
            />
          </div>
        );
      })}
    </div>
  ) as HTMLElement;

  // Subscribe to skin changes to update the DOM
  skins.subscribe(() => {
    const container = view;
    const currentSkins = skins.get();
    
    // Clear existing content
    container.innerHTML = '';
    
    // Add all current skins
    currentSkins.forEach((skin: FallingSkin) => {
      const spriteUrl = getSprite(skin.skin as Skin, Direction.Down, { isRunning: false, frame: 0 });
      const skinElement = (
        <div
          className="absolute w-10 h-10"
          style={{
            left: `${skin.x}px`,
            top: `${skin.y}px`,
            transform: `rotate(${skin.rotation}deg)`,
            transition: 'none',
          }}
        >
          <img
            src={spriteUrl}
            alt={`${skin.skin} character`}
            className="w-full h-full object-contain"
          />
        </div>
      ) as HTMLElement;
      
      container.appendChild(skinElement);
    });
  });

  return view;
};

export default FallingSkins;