import { createSignal, navigate } from "mini";

const LandingPage = () => {

  const Username = createSignal("");

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();

    const username = Username.get();

    Username.set("");

    const usernameInput = document.getElementById("username") as HTMLInputElement;
    usernameInput.value = "";

    try {
      const res = await fetch("http://localhost:8080/nickname", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: username }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to join");
      }
      navigate("/lobby");
    } catch (error) {
      console.error("Error:", error);
    }
  };

  return (
    <div className="bg-gray-500 h-[100vh] flex items-center justify-center relative">
      <form className="flex flex-col items-center justify-center gap-17 w-[70%]" onSubmit={handleSubmit}>
        <h1 className="text-6xl text-white">AMONGOS-DOM</h1>
        <input type="text" id="username" className="border border-gray-300 p-2 rounded w-100" maxLength={15} onChange={(e) => Username.set((e.target as HTMLInputElement).value)} />
        <button type="submit" className="bg-gray-300 text-black p-2 rounded w-40">Join</button>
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
  );
};

export default LandingPage;