import { APP_TIME_ZONE, formatUKDate, formatUKTime } from "../utils/dateTime";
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
  ShieldCheck,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, saveAuth } from "../utils/api";

const originDay = formatUKDate(new Date(), {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const LoginPg = () => {
  const navigate = useNavigate();
  const [usernameIdentify, setUsernameIdentify] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem("vigil_theme") === "dark";
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [time, setTime] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isFormValid = usernameIdentify.trim() !== "" && password.trim() !== "";

  useEffect(() => {
    const updateTime = () => {
      setTime(formatUKTime(new Date(), true));
    };
    updateTime();
    const intervalId = setInterval(updateTime, 1000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("vigil_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("vigil_theme", "light");
    }
  }, [isDarkMode]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorMessage("");

    const trimmedUser = usernameIdentify.trim();
    const isMobile = /^0\\d{10}$/.test(trimmedUser);
    const isEmail = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(trimmedUser);

    if (!trimmedUser) {
      setErrorMessage("Enter your email, username or registered mobile number.");
      return;
    }

    if (isMobile && !/^\\d{6}$/.test(password)) {
      setErrorMessage("Staff authentication requires a 6-digit numeric PIN.");
      return;
    }

    if (!isMobile && isEmail && password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiFetch("/login", {
        method: "POST",
        body: JSON.stringify({
          login: trimmedUser,
          password,
        }),
      });

      if (response.user?.role !== "admin") {
        setErrorMessage(
          "Your account was recognised, but this admin portal is currently for administrator accounts only."
        );
        return;
      }

      saveAuth(
        { token: response.token, user: response.user },
        rememberMe
      );

      navigate("/admin", { replace: true });
    } catch (error) {
      setErrorMessage(error.message || "Unable to sign in. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 md:p-8 bg-canvas dark:bg-canvas-dark transition-colors duration-300">
      <div className="logincard w-full max-w-6xl min-h-[85dvh] lg:h-[90dvh] bg-surface dark:bg-surface-dark flex flex-col lg:flex-row rounded-2xl shadow-2xl overflow-hidden border border-primary/15 dark:border-primary-dark/20">
        {/* ==========================================
            LEFT PANEL: Branding & Operational Overview
            ========================================== */}
        <div
          className="loginLeftCard w-full lg:w-3/5 p-6 sm:p-8 md:p-10 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0, 71, 65, 0.88), rgba(0, 71, 65, 0.96)), url('/cardBg.jpeg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div>
            {/* Logo & Gold Status Tag */}
            <div className="vigilLogo flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center">
                <img
                  src="/Vigil Logo/Fav.png"
                  alt="Vigil logo"
                  className="w-16 sm:w-20 h-auto object-contain shrink-0"
                />
                <div className="logoText flex flex-col ml-2.5">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-widest text-canvas">
                    VIGIL
                  </h1>
                  <span className="text-[10px] font-medium text-canvas/75 uppercase tracking-wider mt-0.5">
                    Smart Scheduling & Attendance
                  </span>
                </div>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-accent/40 bg-accent/10 text-accent text-[10px] font-mono uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Operations Portal</span>
              </span>
            </div>

            {/* Hero Heading */}
            <div className="vigilLogoHeadding mb-7">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 leading-tight">
                Command-grade workforce
                <br />
                assurance & site verification
              </h2>
              <p className="text-xs sm:text-sm text-canvas/75 leading-relaxed max-w-md">
                Engineered for critical infrastructure and multi-site security
                operations. Manage shift rosters, site geofences, and verified
                staff attendance from one unified control portal.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="w-full">
              <div className="flex justify-between items-center mb-3 text-[10px] font-bold text-primary-dark tracking-widest uppercase">
                <span>Platform Assurance Modules</span>
                <span className="text-accent font-mono">UK OPS</span>
              </div>

              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center p-3.5 sm:p-4 rounded-xl bg-[#002f2b]/65 border border-primary-dark/20 backdrop-blur-md transition-colors hover:border-primary-dark/40">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/25 flex items-center justify-center shrink-0">
                    <Fingerprint className="w-5 h-5 text-primary-dark" />
                  </div>
                  <div className="ml-3.5 sm:ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      Biometric Attendance Verification
                    </h3>
                    <p className="text-xs text-canvas/65 mt-0.5">
                      Facial recognition identity checks confirm assigned
                      personnel at every shift clock-in.
                    </p>
                  </div>
                </div>

                <div className="flex items-center p-3.5 sm:p-4 rounded-xl bg-[#002f2b]/65 border border-primary-dark/20 backdrop-blur-md transition-colors hover:border-primary-dark/40">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/25 flex items-center justify-center shrink-0">
                    <Target className="w-5 h-5 text-primary-dark" />
                  </div>
                  <div className="ml-3.5 sm:ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      GPS Geofence Enforcement
                    </h3>
                    <p className="text-xs text-canvas/65 mt-0.5">
                      Automated site boundary validation verifies staff
                      presence within assigned post coordinates.
                    </p>
                  </div>
                </div>

                <div className="flex items-center p-3.5 sm:p-4 rounded-xl bg-[#002f2b]/65 border border-primary-dark/20 backdrop-blur-md transition-colors hover:border-primary-dark/40">
                  <div className="w-10 h-10 rounded-full bg-primary-dark/10 border border-primary-dark/25 flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5 text-primary-dark" />
                  </div>
                  <div className="ml-3.5 sm:ml-4 flex-1">
                    <h3 className="font-bold text-sm text-white">
                      Live Control Room Dispatch Sync
                    </h3>
                    <p className="text-xs text-canvas/65 mt-0.5">
                      Real-time shift allocation, attendance tracking, and
                      automated schedule reminders.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Left Footer: Region & UK Date */}
          <div className="mt-6 lg:mt-0 pt-4 border-t border-primary-dark/20 flex justify-between items-center text-[11px] text-primary-dark font-mono tracking-widest uppercase">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
              <span>{APP_TIME_ZONE}</span>
            </span>
            <span>{originDay}</span>
          </div>
        </div>

        {/* ==========================================
            RIGHT PANEL: Login Form
            ========================================== */}
        <div className="loginRightCard bg-surface dark:bg-surface-dark w-full lg:w-2/5 p-6 sm:p-8 md:p-10 flex flex-col justify-between relative overflow-hidden transition-colors duration-300">
          {/* Top Section with Sliding Theme Toggle */}
          <div className="flex justify-between items-start gap-4">
            <div className="loginCard_topHeader text-start">
              <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-widest text-accent mb-1">
                Authorized Access Only
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-primary dark:text-primary-dark tracking-tight">
                Welcome back
              </h2>
              <p className="text-xs mt-1.5 text-slate-500 dark:text-canvas/60 leading-relaxed">
                Sign in with your operator email or registered staff mobile
                number.
              </p>
            </div>

            {/* Sliding Dark/Light Mode Toggle Switch */}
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

          {/* Middle Section (Form & Error) */}
          <div className="loginCard_middleContent my-8 lg:my-auto w-full">
            {errorMessage && (
              <div className="mb-4 p-3 bg-danger/10 border border-danger/30 rounded-xl text-danger text-xs font-medium leading-relaxed">
                {errorMessage}
              </div>
            )}

            <div className="loginCard_loginForm text-left">
              <form className="w-full" onSubmit={handleLoginSubmit}>
                <label
                  htmlFor="usernameIdentify"
                  className="block text-xs text-slate-700 dark:text-canvas/80 font-bold uppercase tracking-wide mb-2"
                >
                  Email or Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="w-4 h-4 text-primary dark:text-primary-dark" />
                  </div>
                  <input
                    id="usernameIdentify"
                    type="text"
                    value={usernameIdentify}
                    onChange={(e) => setUsernameIdentify(e.target.value)}
                    placeholder="name@vigil.co.uk or 07908940629"
                    required
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 dark:border-primary-dark/25 rounded-xl text-sm placeholder-slate-400 dark:placeholder-canvas/35 text-slate-800 dark:text-canvas focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary-dark focus:border-primary dark:focus:border-primary-dark bg-canvas/40 dark:bg-canvas-dark transition-colors"
                  />
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="password"
                    className="block text-xs text-slate-700 dark:text-canvas/80 font-bold uppercase tracking-wide mb-2"
                  >
                    Password / 6-Digit PIN
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <KeyRound className="w-4 h-4 text-primary dark:text-primary-dark" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password or 6-digit PIN"
                      required
                      className="w-full pl-10 pr-11 py-2.5 border border-slate-300 dark:border-primary-dark/25 rounded-xl text-sm placeholder-slate-400 dark:placeholder-canvas/35 text-slate-800 dark:text-canvas focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-primary-dark focus:border-primary dark:focus:border-primary-dark bg-canvas/40 dark:bg-canvas-dark transition-colors"
                    />
                    {password.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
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

                  {/* Remember me & Forgot Password Row */}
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

                {/* Adaptive Sign-In Button */}
                <button
                  type="submit"
                  disabled={!isFormValid || isLoading}
                  className="mt-6 group relative w-full overflow-hidden rounded-xl bg-primary dark:bg-primary-dark px-4 py-3.5 text-sm font-bold text-white dark:text-canvas-dark shadow-md transition-all duration-200 hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <span>{isLoading ? "Signing in..." : "Sign in"}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </button>
              </form>
            </div>
          </div>

          {/* Right Footer */}
          <div className="loginCard_footer pt-4 border-t border-primary/10 dark:border-primary-dark/20 flex justify-between items-center text-[11px] font-mono tracking-widest uppercase text-slate-500 dark:text-canvas/60">
            <span className="flex items-center gap-1.5 font-semibold text-primary dark:text-primary-dark">
              <span className="w-2 h-2 rounded-full bg-status-ontime animate-pulse"></span>
              <span>SECURE NODE</span>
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