const LobbyHowToPlay = () => {
    return (
         <div className="flex flex-col items-start justify-center gap-4 text-white max-w-xs">
          <div className="bg-gray-800 p-4 rounded-lg border border-gray-600">
            <h2 className="text-xl mb-3 flex justify-center w-full text-yellow-400">🎮 How to Play</h2>
            
            <div className="space-y-3 text-sm">
              <div>
                <h3 className="text-blue-300 mb-1">Movement:</h3>
                <p className="text-gray-300">Use <span className="bg-gray-700 px-1 rounded">WASD</span> or <span className="bg-gray-700 px-1 rounded">Arrow Keys</span> to move</p>
              </div>
              
              <div>
                <h3 className="text-red-300 mb-1">Combat:</h3>
                <p className="text-gray-300">Press <span className="bg-gray-700 px-1 rounded">SPACE</span> to place a bomb</p>
              </div>
              
              <div>
                <h3 className="text-green-300 mb-1">Lives:</h3>
                <p className="text-gray-300">You have 3 lives</p>
              </div>
              
              <div>
                <h3 className="text-purple-300 mb-1">Victory:</h3>
                <p className="text-gray-300">Be the last player standing to win</p>
              </div>
              
              <div>
                <h3 className="text-orange-300 mb-1">Power-ups:</h3>
                <p className="text-gray-300">Lookout for powerups! They give you advantages</p>
              </div>
            </div>
          </div>
        </div>
    );
}

export default LobbyHowToPlay;