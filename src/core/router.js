// Module state
const routes = {};
let notFoundHandler = null;
/**
 * Sets a handler for when no route matches (404 page).
 * @param callback - The function to execute for 404.
 */
export function setNotFound(callback) {
    if (typeof callback !== "function") {
        throw new Error("Not Found handler must be a function.");
    }
    notFoundHandler = callback;
}
/**
 * Registers a route with its associated callback function.
 * @param path - The route path (e.g., "/home").
 * @param callback - Function to execute when the route matches.
 */
export function addRoute(path, callback) {
    if (typeof path !== "string" || typeof callback !== "function") {
        throw new Error("Invalid arguments: path must be string, callback must be function.");
    }
    routes[path] = callback;
}
function runRoute(path) {
    const routeCallback = routes[path];
    if (routeCallback) {
        try {
            routeCallback();
        }
        catch (err) {
            console.error(`Error running route for ${path}:`, err);
        }
    }
    else {
        if (notFoundHandler) {
            notFoundHandler(path);
        }
        else {
            document.body.innerHTML = `
        <div style="display: flex; width: 100%; height: 90vh; align-items: center; justify-content: center;">
          <h1 style="font-weight: lighter;">404 <span style="">|</span> Page Not Found</h1>
        </div>
      `;
        }
    }
}
/**
 * Navigates to a specific path without reloading the page.
 * Updates the browser's history stack and triggers the route.
 * @param path - The new path.
 */
export function navigate(path) {
    if (typeof path !== "string") {
        throw new Error("Path must be a string.");
    }
    if (window.location.pathname !== path) {
        history.pushState({}, "", path);
        runRoute(path);
    }
}
/**
 * Starts the router by listening to browser navigation events.
 * This handles back/forward button clicks.
 */
export function startRouter() {
    window.addEventListener("popstate", () => {
        runRoute(window.location.pathname);
    });
    runRoute(window.location.pathname);
}
