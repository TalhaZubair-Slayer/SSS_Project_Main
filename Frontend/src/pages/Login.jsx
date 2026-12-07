
import {
  Radio,
  Fingerprint,
  Target,
  Mail,
  KeyRound,
  EyeOff,
  Eye,
  ArrowRight,
  Sun,
  Moon,
} from "lucide-react";

import { useState, useEffect } from "react";

const region = "Europe/London";

// Laravel API address
const API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api";

const originDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: region,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
}).format(new Date());

const LoginPg = () => {
  const [usernameIdentify, setUsernameIdentify] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [time, setTime] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isFormValid =
    usernameIdentify.trim() !== "" && password.trim() !== "";

  // UK live clock
  useEffect(() => {
    const updateTime = () => {
      const timeString = new Intl.DateTimeFormat("en-GB", {
        timeZone: region,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(new Date());

      setTime(timeString);
    };

    updateTime();

    const intervalId = setInterval(updateTime, 1000);

    return () => clearInterval(intervalId);
  }, []);

  // Dark / Light mode
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  // Login API connection
  const handleLoginSubmit = async (e) => {
    e.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    const trimmedUser = usernameIdentify.trim();

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          login: trimmedUser,
          password: password,
        }),
      });

      const data = await response.json();

      // Handle unsuccessful login
      if (!response.ok) {
        const validationError = data.errors
          ? Object.values(data.errors).flat()[0]
          : null;

        throw new Error(
          validationError ||
          data.message ||
          "Unable to sign in. Please check your login details."
        );
      }

      // Check that Laravel returned the required information
      if (!data.token || !data.user || !data.user.role) {
        throw new Error("Invalid authentication response from server.");
      }

      // Remove any previous login information
      localStorage.removeItem("vigil_token");
      localStorage.removeItem("vigil_user");

      sessionStorage.removeItem("vigil_token");
      sessionStorage.removeItem("vigil_user");

      // Save according to Remember Me selection
      const storage = rememberMe ? localStorage : sessionStorage;

      storage.setItem("vigil_token", data.token);
      storage.setItem("vigil_user", JSON.stringify(data.user));

      // Display successful login
      const roleName =
        data.user.role.charAt(0).toUpperCase() +
        data.user.role.slice(1);

      setSuccessMessage(
        `Welcome ${data.user.name}! You are successfully signed in as ${roleName}.`
      );

      setPassword("");
      setErrorMessage("");

    } catch (error) {
      console.error("Login error:", error);

      setErrorMessage(
        error.message === "Failed to fetch"
          ? "Unable to connect to Vigil server. Please check that Laravel is running."
          : error.message
      );

    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 md:p-8 bg-canvas dark:bg-canvas-dark transition-colors duration-300">

      <div className="logincard h-[90dvh] w-full max-w-6xl bg-surface dark:bg-surface-dark flex flex-row rounded-2xl shadow-2xl overflow-hidden border border-primary/10 dark:border-primary-dark/15">

        {/* LEFT CARD */}
        <div
          className="loginLeftCard h-full w-3/5 p-8 md:p-10 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0, 71, 65, 0.85), rgba(0, 71, 65, 0.95)), url('/cardBg.jpeg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div>
            <div className="vigilLogo flex items-center justify-start mb-6">
              <img
                src="/Vigil Logo/Fav.png"
                alt="Vigil logo"
                className="w-20 h-auto object-contain"
              />

              <div className="logoText flex flex-col ml-2">
                <h1 className="text-3xl font-bold tracking-widest text-canvas">
                  VIGIL
                </h1>

                <span className="text-[10px] font-medium text-canvas/70 uppercase tracking-wider mt-1">
                  Smart Scheduling & Attendance
                </span>
              </div>
            </div>

            <div className="vigilLogoHeadding mb-8">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-3 leading-tight">
                Command-grade workforce
                <br />
                assurance & site verification
              </h2>

              <p className="text-sm text-canvas/70 leading-relaxed max-w-md">
                Engineered for critical infrastructure and multi-site security
                operations. Real-time roster telemetry and geofence parameters
                remain encrypted until operator authentication.
              </p>
            </div>

            <div className="w-full">
              <div className="flex justify-between items-center mb-3 text-[10px] font-bold text-primary-dark tracking-widest uppercase">
                <span>Active Protection Architecture</span>
              </div>

              <div className="space-y-3">

                <div className="flex items-center p-4 rounded-xl bg-[#002f2b]/60 border border-primary-dark/20 backdrop-blur-md">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/20 flex items-center justify-center shrink-0">
                    <Fingerprint className="w-5 h-5 text-primary-dark" />
                  </div>

                  <div className="ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      Biometric Attendance Verification
                    </h3>

                    <p className="text-xs text-canvas/60 mt-1">
                      Identity verification during shift attendance.
                    </p>
                  </div>
                </div>

                <div className="flex items-center p-4 rounded-xl bg-[#002f2b]/60 border border-primary-dark/20 backdrop-blur-md">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/20 flex items-center justify-center shrink-0">
                    <Target className="w-5 h-5 text-primary-dark" />
                  </div>

                  <div className="ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      Zero-Trust Geofence Enforcement
                    </h3>

                    <p className="text-xs text-canvas/60 mt-1">
                      Location validation for authorised work sites.
                    </p>
                  </div>
                </div>

                <div className="flex items-center p-4 rounded-xl bg-[#002f2b]/60 border border-primary-dark/20 backdrop-blur-md">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/20 flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5 text-primary-dark" />
                  </div>

                  <div className="ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      Live Control Room Dispatch Sync
                    </h3>

                    <p className="text-xs text-canvas/60 mt-1">
                      Automated roster compliance, lone-worker check-ins, and
                      instant escalation protocols.
                    </p>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* LEFT FOOTER */}
          <div className="pt-4 border-t border-primary-dark/20 flex justify-between items-center text-[11px] text-primary-dark font-mono tracking-widest uppercase">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary-dark animate-pulse"></span>
              <span>{region}</span>
            </span>

            <span>{originDay}</span>
          </div>
        </div>

        {/* RIGHT CARD */}
        <div className="loginRightCard bg-surface dark:bg-surface-dark w-2/5 h-full p-8 md:p-10 flex flex-col justify-between relative overflow-hidden transition-colors duration-300">

          {/* HEADER */}
          <div className="flex justify-between items-start gap-4">
            <div className="loginCard_topHeader text-start">
              <h1 className="text-3xl font-bold text-primary dark:text-primary-dark uppercase tracking-wider">
                Login
              </h1>

              <p className="text-xs mt-2 text-slate-500 dark:text-canvas/60">
                Authenticate to access live site telemetry, shift rosters and
                attendance logs.
              </p>
            </div>

            {/* DARK MODE */}
            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              aria-label="Toggle Dark Mode"
              className="relative w-14 h-7 rounded-full bg-canvas dark:bg-canvas-dark border border-primary/20 dark:border-primary-dark/30 p-1 transition-colors duration-300 cursor-pointer focus:outline-none shrink-0"
            >
              <div
                className={`flex items-center justify-center w-5 h-5 rounded-full bg-primary dark:bg-primary-dark shadow-sm transform transition-transform duration-300 ${
                  isDarkMode ? "translate-x-6.5" : "translate-x-0"
                }`}
              >
                {isDarkMode ? (
                  <Moon className="w-3 h-3 text-canvas-dark" />
                ) : (
                  <Sun className="w-3 h-3 text-surface" />
                )}
              </div>
            </button>
          </div>

          {/* LOGIN FORM */}
          <div className="loginCard_middleContent my-auto w-full">

            {errorMessage && (
              <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-xl text-danger text-xs font-medium">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="mb-4 p-3 bg-status-ontime/10 border border-status-ontime/30 rounded-xl text-status-ontime text-xs font-medium">
                {successMessage}
              </div>
            )}

            <div className="loginCard_loginForm text-left">
              <form className="w-full" onSubmit={handleLoginSubmit}>

                {/* USERNAME / EMAIL / PHONE */}
                <label className="block text-xs text-slate-700 dark:text-canvas/80 font-bold uppercase tracking-wide mb-2">
                  Username, Email or Mobile Number
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="w-4 h-4 text-primary dark:text-primary-dark" />
                  </div>

                  <input
                    type="text"
                    value={usernameIdentify}
                    onChange={(e) => {
                      setUsernameIdentify(e.target.value);
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    placeholder="Enter username, email or mobile number"
                    required
                    autoComplete="username"
                    className="w-full pl-10 pr-3 py-2.5 border border-slate-300 dark:border-primary-dark/25 rounded-xl text-sm placeholder-slate-400 dark:placeholder-canvas/35 text-slate-800 dark:text-canvas focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary-dark focus:border-primary dark:focus:border-primary-dark bg-canvas/40 dark:bg-canvas-dark"
                  />
                </div>

                {/* PASSWORD / PIN */}
                <div className="mt-4">
                  <label className="block text-xs text-slate-700 dark:text-canvas/80 font-bold uppercase tracking-wide mb-2">
                    Password / 6-Digit PIN
                  </label>

                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <KeyRound className="w-4 h-4 text-primary dark:text-primary-dark" />
                    </div>

                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMessage("");
                        setSuccessMessage("");
                      }}
                      placeholder="Enter your password or 6-digit PIN"
                      required
                      autoComplete="current-password"
                      className="w-full pl-10 pr-10 py-2.5 border border-slate-300 dark:border-primary-dark/25 rounded-xl text-sm placeholder-slate-400 dark:placeholder-canvas/35 text-slate-800 dark:text-canvas focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary-dark focus:border-primary dark:focus:border-primary-dark bg-canvas/40 dark:bg-canvas-dark"
                    />

                    {password.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-primary dark:hover:text-primary-dark cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* REMEMBER ME / FORGOT PASSWORD */}
                  <div className="Loginfooter flex justify-between items-center mt-4">
                    <div className="flex items-center">
                      <input
                        className="w-4 h-4 rounded border-slate-300 dark:border-primary-dark/30 accent-primary dark:accent-primary-dark cursor-pointer"
                        type="checkbox"
                        name="rememberMe"
                        id="rememberMe"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />

                      <label
                        htmlFor="rememberMe"
                        className="ml-2 text-xs text-slate-600 dark:text-canvas/70 select-none cursor-pointer"
                      >
                        Remember me
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setErrorMessage(
                          "Contact your Control Room Administrator to reset credentials."
                        )
                      }
                      className="text-xs font-semibold text-primary dark:text-primary-dark hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>

                {/* SIGN IN BUTTON */}
                <button
                  type="submit"
                  disabled={!isFormValid || isLoading}
                  className="mt-6 group relative w-full overflow-hidden rounded-xl bg-primary dark:bg-primary-dark px-4 py-3.5 text-sm font-bold text-white dark:text-canvas-dark shadow-md transition-all duration-200 hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <span>
                      {isLoading ? "Authenticating..." : "Sign in"}
                    </span>

                    {!isLoading && (
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    )}
                  </span>
                </button>

              </form>
            </div>
          </div>

          {/* RIGHT FOOTER */}
          <div className="loginCard_footer pt-4 border-t border-primary/10 dark:border-primary-dark/20 flex justify-between items-center text-[11px] font-mono tracking-widest uppercase text-slate-500 dark:text-canvas/60">
            <span className="font-semibold text-primary dark:text-primary-dark">
              UK LIVE CLOCK
            </span>

            <span className="bg-canvas dark:bg-canvas-dark border border-primary/15 dark:border-primary-dark/25 px-2.5 py-0.5 rounded text-primary dark:text-primary-dark font-bold">
              {time || "00:00:00"}
            </span>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPg;
