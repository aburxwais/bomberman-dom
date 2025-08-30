import { createSignal, navigate } from "mini";
import { getSocket } from "../lib/socket";

const LandingPage = () => {
  const Username = createSignal("");
  const errorMessage = createSignal("");
  const isConnecting = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const username = Username.get().trim();
    if (!username) return;

    // reset UI
    errorMessage.set("");
    isConnecting.set(true);

    // reserve nickname via REST
    try {
      const res = await fetch("http://localhost:8080/nickname", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join");
    } catch (err) {
      errorMessage.set(err instanceof Error ? err.message : "Failed to join");
      isConnecting.set(false);
      return;
    }

    // persist nick and connect socket with auth
    localStorage.setItem("nick", username);
    const socket = getSocket();
    socket.auth = { username };

    socket.once("auth:ok", () => {
      isConnecting.set(false);
      Username.set("");
      const usernameInput = document.getElementById("username") as HTMLInputElement | null;
      if (usernameInput) usernameInput.value = "";
      navigate("/lobby");
      socket.emit('lobby:chat', `${username} has joined the lobby`);
    });

    socket.once("auth:error", (message: string) => {
      isConnecting.set(false);
      errorMessage.set(message || "Unable to join");
      socket.disconnect();
    });

    socket.once("connect_error", () => {
      isConnecting.set(false);
      errorMessage.set("Connection failed. Please try again.");
      socket.disconnect();
    });

    socket.connect();
  };

  const view = (
    <div className="bg-gray-500 h-[100vh] flex items-center justify-center relative">
      <form className="flex flex-col items-center justify-center gap-6 w-[70%]" onSubmit={handleSubmit}>
        <h1 className="text-5xl text-white">AMONGUS-DOM</h1>

        <div
          id="error-container"
          className="hidden bg-red-500 text-white p-3 rounded w-100 text-center"
        />

        <input
          type="text"
          id="username"
          className="border border-gray-300 p-2 rounded w-100"
          maxLength={15}
          disabled={isConnecting.get()}
          onInput={(e) => Username.set((e.target as HTMLInputElement).value)}
        />

        <button
          id="join-btn"
          type="submit"
          className="bg-gray-300 text-black p-2 rounded w-40 disabled:opacity-50"
          disabled={isConnecting.get()}
        >
          {isConnecting.get() ? "Connecting..." : "Join"}
        </button>
      </form>
      <div className="w-[30%] p-6 m-6 bg-white border border-gray-300 rounded flex flex-col items-center justify-center">
        <h1>Waiting List</h1>
        <ul className="w-full">
          <li className="border-b border-gray-500 py-2">Player 1</li>
          <li className="border-b border-gray-500 py-2">Player 1</li>
          <li className="border-b border-gray-500 py-2">Player 1</li>
        </ul>
      </div>
    </div>
  ) as HTMLElement;

  const updateError = () => {
    const host = view.querySelector("#error-container") as HTMLElement | null;
    if (!host) return;
    const msg = errorMessage.get();
    host.textContent = msg;
    if (msg) host.classList.remove("hidden");
    else host.classList.add("hidden");
  };
  errorMessage.subscribe(updateError);

  const updateConnecting = () => {
    const inputEl = view.querySelector("#username") as HTMLInputElement | null;
    const btnEl = view.querySelector("#join-btn") as HTMLButtonElement | null;
    const connecting = isConnecting.get();
    if (inputEl) inputEl.disabled = connecting;
    if (btnEl) {
      btnEl.disabled = connecting;
      btnEl.textContent = connecting ? "Connecting..." : "Join";
    }
  };
  isConnecting.subscribe(updateConnecting);

  return view;
};

export default LandingPage;
