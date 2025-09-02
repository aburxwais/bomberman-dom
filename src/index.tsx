import { addRoute, createRoot, startRouter, navigate } from "mini";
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

const canAccessLobby = (): boolean => {
  const socket = getSocket();
  return socket.connected && !isUserWaiting();
};

// const canAccessGame = (): boolean => {
//   const socket = getSocket();
//   // TODO: will be adding the timer functionality instead for lobby -> game
//   return socket.connected && !isUserWaiting();
// };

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
