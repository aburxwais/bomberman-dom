import { navigate } from "mini";
import FallingSkins from "../../components/fallingSkins";

const ErrorPage = () => {
  const handleGoHome = () => {
    navigate("/");
  };

  const view = (
    <div className="h-[100vh] flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {/* Left falling skins */}
      <div className="absolute left-0 top-0">{FallingSkins()}</div>

      {/* Center falling skins */}
      <div className="absolute left-[72%] top-0 transform -translate-x-1/2">
        {FallingSkins()}
      </div>

      {/* Middle second falling skins */}
      <div className="absolute left-[30%] top-0">{FallingSkins()}</div>

      {/* Middle second falling skins */}
      <div className="absolute left-[50%] top-0">{FallingSkins()}</div>

      {/* Animated background elements */}
      <div className="absolute inset-0 bg-black opacity-20"></div>

      {/* Floating orbs */}
      <div className="absolute top-20 left-20 w-32 h-32 bg-gradient-to-r from-pink-500 to-violet-500 rounded-full opacity-20 animate-pulse"></div>
      <div className="absolute bottom-32 right-32 w-24 h-24 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full opacity-25 animate-bounce"></div>
      <div className="absolute top-1/3 right-20 w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full opacity-30 animate-ping"></div>

      {/* Main content */}
      <div className="relative z-20 text-center text-white max-w-2xl mx-auto px-8">
        {/* Error code with glow effect */}
        <div className="mb-8">
          <h1 className="text-9xl font-black mb-4 bg-gradient-to-r from-red-500 via-pink-500 to-purple-500 bg-clip-text text-transparent animate-pulse">
            404
          </h1>
          <div className="h-1 w-32 bg-gradient-to-r from-red-500 to-purple-500 mx-auto rounded-full shadow-lg shadow-purple-500/50"></div>
        </div>

        {/* Error message */}
        <div className="mb-12 space-y-4">
          <h2 className="text-4xl mb-4 bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
            Oops! Page Not Found
          </h2>
        </div>

        {/* Action buttons */}
        <div className="space-y-4">
          <button
            onClick={handleGoHome}
            className="group relative px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-full text-white text-lg transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/25"
          >
            <span className="relative z-10">Return to Safety</span>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full blur opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>

      {/* Particles effect */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-1/4 w-2 h-2 bg-white rounded-full opacity-40 animate-twinkle"></div>
        <div className="absolute top-1/3 left-3/4 w-1 h-1 bg-cyan-400 rounded-full opacity-60 animate-twinkle animation-delay-1000"></div>
        <div className="absolute bottom-1/4 left-1/3 w-3 h-3 bg-purple-400 rounded-full opacity-30 animate-twinkle animation-delay-2000"></div>
        <div className="absolute top-2/3 right-1/4 w-2 h-2 bg-pink-400 rounded-full opacity-50 animate-twinkle animation-delay-3000"></div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/30 to-transparent"></div>
    </div>
  ) as HTMLElement;

  return view;
};

export default ErrorPage;
