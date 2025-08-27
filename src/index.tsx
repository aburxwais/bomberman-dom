import { addRoute, createRoot, startRouter } from "mini";
import LandingPage from "./pages/landingPage";
import { LobbyPage } from "./pages/lobbyPage";

const root = createRoot('#root');


addRoute("/", () => {
    root.render(<LandingPage />);
});

addRoute("/lobby", () => {
    root.render(<LobbyPage />);
});

startRouter();