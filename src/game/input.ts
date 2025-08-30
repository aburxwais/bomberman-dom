// handle all user inputs

const pressed = new Set<string>();

export function initInput() {
    const onDown = (e: KeyboardEvent) => pressed.add(e.key);
    const onUp   = (e: KeyboardEvent) => pressed.delete(e.key);
    
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    return () => {
        window.removeEventListener("keydown", onDown);
        window.removeEventListener("keyup", onUp);
        pressed.clear();
    };
}

export function isDown(key: string) {
    return pressed.has(key);
}  