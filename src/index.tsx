import { addRoute, createRoot, startRouter } from "mini";
import LandingPage from "./pages/landingPage";

const root = createRoot('#root');


addRoute("/", () => {
    root.render(<LandingPage />);
});

startRouter();