
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import LoginPg from "./pages/Login";
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Schedule from "./pages/admin/Schedule";
import Staff from "./pages/admin/Staff";
import Clients from "./pages/admin/Clients";
import Sites from "./pages/admin/Sites";
import Attendance from "./pages/admin/Attendance";
import Users from "./pages/admin/Users";
import { getStoredAuth } from "./utils/api";

const RequireAdmin = () => {
  const auth = getStoredAuth();
  if (!auth?.token || auth.user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPg />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="staff" element={<Staff />} />
            <Route path="clients" element={<Clients />} />
            <Route path="sites" element={<Sites />} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
