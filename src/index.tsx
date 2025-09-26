import { addRoute, createRoot, startRouter, navigate, createSignal, setNotFound } from "mini";
import LandingPage from "./pages/landingPage/landingPage";
import LobbyPage from "./pages/lobbyPage/lobbyPage";
import GamePage from "./pages/gamePage/gamePage";
import ErrorPage from "./pages/errorPage/errorPage";
import { getSocket } from "./lib/socket";

const root = createRoot("#root");

// Store waiting state globally using framework signal
export const userWaitingSignal = createSignal(false);
export const setUserWaiting = userWaitingSignal.set;
export const isUserWaiting = () => userWaitingSignal.get();

const canAccess = (): boolean => {
  const socket = getSocket();
  return socket.connected && !isUserWaiting();
};

addRoute("/", () => {
  root.render(<LandingPage />);
});

addRoute("/lobby", () => {
  // if (!canAccess()) {
  //   navigate("/");
  //   root.render(<LandingPage />);
  //   return;
  // }
  root.render(<LobbyPage />);
});

addRoute("/game", () => {
  if (!canAccess()) {
    navigate("/");
    root.render(<LandingPage />);
    return;
  }
  root.render(<GamePage />);
});

setNotFound(() => root.render(<ErrorPage />));

startRouter();
