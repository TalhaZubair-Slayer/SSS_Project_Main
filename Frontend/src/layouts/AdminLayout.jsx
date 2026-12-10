import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

const AdminLayout = ({ role = "admin" }) => {
  // Starts expanded on full desktop (>=1024px), and as a docked icon rail on tablet & mobile
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);

  return (
    <div className="flex min-h-dvh w-full bg-canvas dark:bg-canvas-dark text-slate-900 dark:text-canvas transition-colors duration-200">
      {/* Unified Docked Sidebar across Mobile, Tablet, and Desktop */}
      <Sidebar
        role={role}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pt-4 md:pt-5 px-4 sm:px-6 md:px-8 pb-8">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;