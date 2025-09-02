import { addRoute, createRoot, startRouter } from "mini";
import LandingPage from "./pages/landingPage";
import LobbyPage from "./pages/lobbyPage";
import GamePage from "./pages/gamePage";
import { getSocket } from "./lib/socket";

const root = createRoot("#root");

// Store waiting state globally
let userWaitingState = false;
export const setUserWaiting = (waiting: boolean) => {
  userWaitingState = waiting;
};
export const isUserWaiting = () => userWaitingState;

// Helper function to check if user can access protected routes
const canAccessLobby = (): boolean => {
  const socket = getSocket();
  // Check if socket is connected and user is not in waiting state
  return socket.connected && !isUserWaiting();
};

const canAccessGame = (): boolean => {
  const socket = getSocket();
  // Add your game access logic here
  return socket.connected && !isUserWaiting();
};

addRoute("/", () => {
  root.render(<LandingPage />);
});

addRoute("/lobby", () => {
  if (!canAccessLobby()) {
    // Redirect to landing page if user can't access lobby
    window.history.pushState({}, "", "/");
    root.render(<LandingPage />);
    return;
  }
  root.render(<LobbyPage />);
});

addRoute("/game", () => {
  if (!canAccessGame()) {
    // Redirect to landing page if user can't access game
    window.history.pushState({}, "", "/");
    root.render(<LandingPage />);
    return;
  }
  root.render(<GamePage />);
});

startRouter();