import { addRoute, createRoot, startRouter } from "mini";
import LandingPage from "./pages/landingPage";
import { LobbyPage } from "./pages/lobbyPage";
import GamePage from "./pages/GamePage";

const root = createRoot('#root');


addRoute("/", () => {
    root.render(<LandingPage />);
});

addRoute("/lobby", () => {
    root.render(<LobbyPage />);
});

addRoute("/game", () => {
    root.render(<GamePage/>);
});

startRouter();