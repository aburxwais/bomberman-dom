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

    // Clear any previous error
    errorMessage.set("");
    isConnecting.set(true);



    try {
      const res = await fetch("http://localhost:8080/nickname", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join");
    } catch (err) {
      console.error("Error:", err);
      errorMessage.set(err instanceof Error ? err.message : "Failed to join");
      isConnecting.set(false);
      return;
    }

    // persist nick for the lobby handshake
    localStorage.setItem("nick", username);

    const socket = getSocket();
    socket.auth = { username };

    // Listen for auth success
    socket.once("auth:ok", () => {
      isConnecting.set(false);
      Username.set("");
      const usernameInput = document.getElementById("username") as HTMLInputElement | null;
      if (usernameInput) usernameInput.value = "";
      navigate("/lobby");
    });

    // Listen for auth error (lobby full)
    socket.once("auth:error", (message: string) => {
      isConnecting.set(false);
      renderError(message);
      socket.disconnect();
    });

    // Listen for connection errors
    socket.once("connect_error", () => {
      isConnecting.set(false);
      errorMessage.set("Connection failed. Please try again.");
      socket.disconnect();
    });

    socket.connect();
  };

  const view = (
    <div className="bg-gray-500 h-[100vh] flex items-center justify-center relative">
      <form className="flex flex-col items-center justify-center gap-17 w-[70%]" onSubmit={handleSubmit}>
        <h1 className="text-5xl text-white">AMONGOS-DOM</h1>

        {errorMessage.get() && (
          <div id="error-container" className="bg-red-500 text-white p-3 rounded w-100 text-center">
            {errorMessage.get()}
          </div>
        )}

        <input
          type="text"
          id="username"
          className="border border-gray-300 p-2 rounded w-100"
          maxLength={15}
          disabled={isConnecting.get()}
          onInput={(e) => Username.set((e.target as HTMLInputElement).value)}
        />

        <button
          type="submit"
          className="bg-gray-300 text-black p-2 rounded w-40 disabled:opacity-50"
          disabled={isConnecting.get()}
        >
          {isConnecting.get() ? "Connecting..." : "Join"}
        </button>
      </form>
    </div>
  );

  const renderError = (message: string) => {
    const host = view.querySelector("#error-container") as HTMLElement | null;
    if (!host) return;
    const next = (
      <div className="bg-red-500 text-white p-3 rounded w-100 text-center">
        {message}
      </div>
    ) as HTMLElement;
    host.replaceChildren(...Array.from(next.childNodes));
    host.scrollTop = host.scrollHeight;
  }

  return view;
};

export default LandingPage;