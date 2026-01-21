import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";

import AppLayout from "./pages/applayout";
import Registration from "./pages/registration";
import Login from "./pages/login";
import Dashboard from "./pages/dashboard";
import Home from "./components/home";
import ChangePassword from "./pages/changepassword";
import SendMail from "./pages/sendmail";
import ResetPassword from "./pages/resetpassword";
import History from "./pages/history";
import { fetchProfile } from "./api/auth";
import { clearCredentials, setCredentials } from "./features/auth/authslice";
import UpdateProfile from "./pages/updateproifle";

// React Query Client
const queryClient = new QueryClient();

export default function App() {
  const dispatch = useDispatch();
  const token = localStorage.getItem("access");

  // 🌙 THEME STATE (GLOBAL)
  const [theme, setTheme] = useState(
    localStorage.getItem("theme") || "light"
  );

  // 🌙 APPLY THEME TO <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  // 🔐 AUTH CHECK (UNCHANGED)
  useEffect(() => {
    const checkAuth = async () => {
      if (!token) {
        dispatch(clearCredentials());
        return;
      }

      try {
        const profile = await fetchProfile();
        dispatch(
          setCredentials({
            user: profile,
            token: { access: token },
          })
        );
      } catch (error) {
        if (error?.response?.status === 401) {
          dispatch(clearCredentials());
        }
      }
    };

    checkAuth();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* 🌙 GLOBAL DARK MODE WRAPPER */}
      <div className="min-h-screen bg-gray-100 text-gray-900 dark:bg-gray-900 dark:text-gray-100 transition-colors duration-300">
        <BrowserRouter>
          <Routes>
            <Route
              element={
                <AppLayout theme={theme} setTheme={setTheme} />
              }
            >
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/update-profile" element={<UpdateProfile />} />
              <Route path="/register" element={<Registration />} />
              <Route path="/changepassword" element={<ChangePassword />} />
              <Route path="/history" element={<History />} />
              <Route path="/sendmail" element={<SendMail />} />
              <Route
                path="/password-reset-confirm/:uid/:token"
                element={<ResetPassword />}
              />
              <Route path="/" element={<Home />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </div>
    </QueryClientProvider>
  );
}
