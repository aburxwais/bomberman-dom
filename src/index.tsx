import { addRoute, createRoot, startRouter, navigate, createSignal } from "mini";
import LandingPage from "./pages/landingPage/landingPage";
import LobbyPage from "./pages/lobbyPage/lobbyPage";
import GamePage from "./pages/gamePage/gamePage";
import { getSocket } from "./lib/socket";

const root = createRoot("#root");

// Store waiting state globally using framework signal
export const userWaitingSignal = createSignal(false);
export const setUserWaiting = userWaitingSignal.set;
export const isUserWaiting = () => userWaitingSignal.get();

const canAccessLobby = (): boolean => {
  const socket = getSocket();
  return socket.connected && !isUserWaiting();
};

const canAccessGame = (): boolean => {
  const socket = getSocket();
  // Player can access game if they're connected and not in waiting state
  return socket.connected && !isUserWaiting();
};


addRoute("/", () => {
  root.render(<LandingPage />);
});

addRoute("/lobby", () => {
  if (!canAccessLobby()) {
    navigate("/");
    root.render(<LandingPage />);
    return;
  }
  root.render(<LobbyPage />);
});

addRoute("/game", () => {
  // if (!canAccessGame()) {
  //   navigate("/");
  //   root.render(<LandingPage />);
  //   return;
  // }
  root.render(<GamePage />);
});

startRouter();
