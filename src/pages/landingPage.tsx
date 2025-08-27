import { createSignal, effect, navigate } from "mini";

interface User {
  username: string;
  lives: number;
}

const LandingPage = () => {

  const Username = createSignal("");
  const WaitingList = createSignal<Array<User>>([]);

  // Only fetch once on mount
  effect(() => {
    const fetchNickname = async () => {
      try {
        // WaitingList.set([{username: "test", lives: 3},{username: "test1", lives: 3}])
        const res = await fetch("http://localhost:8080/waitinglist", { method: "GET" });
        const data = await res.json();
        // ensure shape is an array:
        const waitingListUsers = data;
        WaitingList.set(waitingListUsers);

        
      } catch (err) {
        console.error(err);
        WaitingList.set([]); // optional fallback
      }
    };
    fetchNickname();
  }, []); 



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
        <ul>
          {
            WaitingList.get().map((player: { username: string }, index: number) => (
              <li key={index} className="border-b border-gray-300 py-2">{player.username}</li>
            ))
          }
        </ul>
      </div>
    </div>
  );
};

export default LandingPage;