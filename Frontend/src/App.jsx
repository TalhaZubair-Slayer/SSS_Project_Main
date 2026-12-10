
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LoginPg from "./pages/Login";
import AdminLayout from "./layouts/AdminLayout";

import AdminDashboard from "./pages/admin/AdminDashboard";
import Schedule from "./pages/admin/Schedule";
import Staff from "./pages/admin/Staff";
import Clients from "./pages/admin/Clients";
import Sites from "./pages/admin/Sites";
import Attendance from "./pages/admin/Attendance";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Login */}
        <Route path="/" element={<LoginPg />} />

        {/* Admin Panel */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="staff" element={<Staff />} />
          <Route path="clients" element={<Clients />} />
          <Route path="sites" element={<Sites />} />
          <Route path="attendance" element={<Attendance />} />
        </Route>

        {/* Unknown URLs */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
