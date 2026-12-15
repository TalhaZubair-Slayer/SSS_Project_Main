import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  UserCog,
  Building2,
  MapPin,
  ClipboardCheck,
  PanelLeftOpen,
  X,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";

const roleMenus = {
  admin: [
    { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
    { name: "Schedule", path: "/admin/schedule", icon: CalendarDays },
    { name: "Staff", path: "/admin/staff", icon: Users },
    { name: "Clients", path: "/admin/clients", icon: Building2 },
    { name: "Sites", path: "/admin/sites", icon: MapPin },
    { name: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
    { name: "Users", path: "/admin/users", icon: UserCog },
  ],
  client: [],
  staff: [],
};

const Sidebar = ({ role = "admin", sidebarOpen, setSidebarOpen }) => {
  const menuItems = roleMenus[role] || [];

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem("vigil_theme") === "dark";
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("vigil_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("vigil_theme", "light");
    }
  }, [isDarkMode]);

  return (
    <>
      {/* Backdrop when expanded on mobile (< 768px) */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Keeps the 68px rail space reserved on mobile when expanded so content doesn't jump */}
      {sidebarOpen && <div className="w-[68px] shrink-0 md:hidden" aria-hidden="true" />}

      <aside
        className={`top-0 left-0 z-40 h-dvh shrink-0
        bg-surface dark:bg-surface-dark
        border-r border-primary/12 dark:border-primary-dark/15
        flex flex-col justify-between overflow-y-auto overflow-x-hidden
        transition-[width] duration-200 ease-out
        ${
          sidebarOpen
            ? "fixed md:sticky w-[250px] md:w-[260px] shadow-2xl md:shadow-none"
            : "sticky w-[68px] sm:w-[80px]"
        }`}
      >
        {/* ==========================================
            TOP: Brand Header
            ========================================== */}
        <div>
          <div
            className={`h-16 border-b border-primary/10 dark:border-primary-dark/15 flex items-center ${
              sidebarOpen ? "px-5 justify-between" : "px-2 sm:px-5 justify-center"
            }`}
          >
            {sidebarOpen ? (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/Vigil Logo/Fav.png"
                    alt="Vigil"
                    className="w-9 h-9 rounded-xl object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="font-bold text-base tracking-wider text-primary dark:text-primary-dark truncate">
                      VIGIL
                    </h2>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-canvas/55 truncate">
                      Operations Portal
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg
                  text-slate-400 dark:text-canvas/60
                  hover:bg-primary/10 dark:hover:bg-primary-dark/15
                  hover:text-primary dark:hover:text-primary-dark
                  transition-colors duration-150 cursor-pointer shrink-0"
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <X size={18} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="group relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center
                hover:bg-primary/10 dark:hover:bg-primary-dark/15
                transition-colors duration-150 cursor-pointer"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <img
                  src="/Vigil Logo/Fav.png"
                  alt="Vigil"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain transition-opacity duration-150 group-hover:opacity-0"
                />
                <PanelLeftOpen
                  size={19}
                  className="absolute text-primary dark:text-primary-dark opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                />
              </button>
            )}
          </div>

          {/* ==========================================
              MIDDLE: Navigation Links
              ========================================== */}
          <nav className={sidebarOpen ? "px-3.5 py-4" : "px-2 sm:px-3.5 py-4"}>
            {sidebarOpen && (
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-canvas/40 px-3.5 pb-2.5">
                Main Menu
              </p>
            )}

            <div className="space-y-1.5">
              {menuItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === `/${role}`}
                    onClick={() => {
                      if (window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    title={!sidebarOpen ? item.name : undefined}
                    className={({ isActive }) =>
                      `flex items-center min-h-[44px] rounded-xl transition-colors duration-150
                      ${sidebarOpen ? "gap-3.5 px-3.5" : "justify-center px-1.5"}
                      ${
                        isActive
                          ? "bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark font-semibold shadow-sm"
                          : "text-slate-600 dark:text-canvas/75 hover:bg-primary/8 dark:hover:bg-primary-dark/12 hover:text-primary dark:hover:text-primary-dark"
                      }`
                    }
                  >
                    <Icon size={19} className="shrink-0" />

                    {sidebarOpen && (
                      <span className="text-sm whitespace-nowrap truncate">
                        {item.name}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        </div>

        {/* ==========================================
            BOTTOM: Expand Button (Collapsed), Theme Toggle & System Info
            ========================================== */}
        <div
          className={`border-t border-primary/10 dark:border-primary-dark/15 ${
            sidebarOpen ? "p-3.5" : "p-2.5 sm:p-3.5"
          }`}
        >
          {sidebarOpen ? (
            <div className="space-y-3.5">
              {/* Padded Sliding Theme Switch when Open */}
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-canvas/75 dark:bg-canvas-dark/85 border border-primary/10 dark:border-primary-dark/15">
                <div className="flex items-center gap-2.5">
                  {isDarkMode ? (
                    <Moon className="w-4 h-4 text-primary-dark shrink-0" />
                  ) : (
                    <Sun className="w-4 h-4 text-accent shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-slate-700 dark:text-canvas/80">
                    {isDarkMode ? "Dark Mode" : "Light Mode"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  aria-label="Toggle Dark Mode"
                  className="relative w-11 h-6 rounded-full bg-surface dark:bg-surface-dark border border-primary/20 dark:border-primary-dark/30 p-1 transition-colors duration-200 cursor-pointer focus:outline-none shrink-0"
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-primary dark:bg-primary-dark shadow-sm transition-transform duration-200 ease-out ${
                      isDarkMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* System / Role Identity */}
              <div className="flex items-center gap-3 px-1.5 pt-0.5">
                <div className="w-10 h-10 rounded-full bg-primary/10 dark:bg-primary-dark/15 border border-accent/40 flex items-center justify-center shrink-0">
                  <ShieldCheck
                    size={18}
                    className="text-primary dark:text-primary-dark"
                  />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-canvas truncate">
                    Vigil System
                  </p>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-accent truncate">
                    {role} Panel
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5">
              {/* Visible Expand Sidebar Button */}
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center
                bg-primary/10 dark:bg-primary-dark/15
                border border-primary/20 dark:border-primary-dark/30
                text-primary dark:text-primary-dark
                hover:bg-primary hover:text-white dark:hover:bg-primary-dark dark:hover:text-canvas-dark
                transition-colors duration-150 cursor-pointer"
              >
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              </button>

              {/* Single Theme Icon Button */}
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center
                bg-canvas/75 dark:bg-canvas-dark/85
                border border-primary/12 dark:border-primary-dark/20
                hover:border-primary/35 dark:hover:border-primary-dark/45
                transition-colors duration-150 cursor-pointer"
              >
                {isDarkMode ? (
                  <Moon className="w-[18px] h-[18px] text-primary-dark" />
                ) : (
                  <Sun className="w-[18px] h-[18px] text-accent" />
                )}
              </button>

              <div className="w-8 border-t border-primary/10 dark:border-primary-dark/15 my-0.5" />

              {/* Role Badge */}
              <div
                className="w-10 h-10 rounded-full bg-primary/10 dark:bg-primary-dark/15 border border-accent/40 flex items-center justify-center shrink-0"
                title={`Vigil System (${role} Panel)`}
              >
                <ShieldCheck
                  size={18}
                  className="text-primary dark:text-primary-dark"
                />
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;