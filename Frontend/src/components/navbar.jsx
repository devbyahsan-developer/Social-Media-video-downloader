import { useState } from "react";
import {
    User,
    LogOut,
    History,
    KeyRound,
    Sun,
    Moon,
    Menu,
    X,
    Home,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearCredentials } from "../features/auth/authslice";

export default function Navbar({ theme, setTheme }) {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { isAuthenticated } = useSelector((state) => state.auth);

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // 🔹 Logout
    const handleLogout = () => {
        dispatch(clearCredentials());
        navigate("/");
    };

    return (
        <nav className="flex justify-between items-center px-4 md:px-8 py-4 shadow-md bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 dark:from-purple-900 dark:via-pink-900 dark:to-blue-900 backdrop-blur-md rounded-b-xl relative z-50">
            <h1
                className="text-lg md:text-2xl font-bold text-white drop-shadow cursor-pointer"
                onClick={() => navigate("/")}
            >
                VideoDownloader
            </h1>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center gap-3 md:gap-5">
                {/* Home button */}
                <button
                    className="px-4 py-2 rounded-lg bg-white/80 hover:bg-white text-purple-600 font-medium shadow transition"
                    onClick={() => navigate("/")}
                >
                    <Home size={18} className="inline mr-1" /> Home
                </button>

                {/* Theme Switch */}
                <button
                    onClick={() =>
                        setTheme(theme === "dark" ? "light" : "dark")
                    }
                    className="p-2 rounded-full bg-white/70 dark:bg-gray-700/70 shadow hover:bg-gray-200 dark:hover:bg-gray-600 transition"
                >
                    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                {!isAuthenticated ? (
                    <div className="flex gap-2">
                        <button
                            className="px-4 py-2 rounded-lg bg-white/80 hover:bg-white text-purple-600 font-medium shadow transition"
                            onClick={() => navigate("/login")}
                        >
                            Login
                        </button>
                        <button
                            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium shadow transition"
                            onClick={() => navigate("/register")}
                        >
                            Register
                        </button>
                    </div>
                ) : (
                    <div className="relative flex items-center gap-2">
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white font-medium shadow hover:bg-purple-700 transition"
                        >
                            <User size={18} />
                            <span className="hidden sm:inline">Profile</span>
                        </button>

                        {dropdownOpen && (
                            <div className="absolute top-full right-0 mt-2 w-56 bg-white/90 dark:bg-gray-800/90 shadow-lg rounded-xl z-50 backdrop-blur-md">
                                <button
                                    className="w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition"
                                    onClick={() => {
                                        navigate("/dashboard");
                                        setDropdownOpen(false);
                                    }}
                                >
                                    <User size={16} /> Dashboard
                                </button>
                                <button
                                    className="w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition"
                                    onClick={() => {
                                        navigate("/history");
                                        setDropdownOpen(false);
                                    }}
                                >
                                    <History size={16} /> History
                                </button>
                                <button
                                    className="w-full px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition"
                                    onClick={() => {
                                        navigate("/changepassword");
                                        setDropdownOpen(false);
                                    }}
                                >
                                    <KeyRound size={16} /> Change Password
                                </button>
                                <button
                                    className="w-full px-4 py-2 hover:bg-red-100 dark:hover:bg-red-700 flex items-center gap-2 text-red-600 transition"
                                    onClick={() => {
                                        handleLogout();
                                        setDropdownOpen(false);
                                    }}
                                >
                                    <LogOut size={16} /> Logout
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Mobile Menu */}
            <div className="md:hidden">
                <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="p-2 rounded-lg bg-white/70 dark:bg-gray-700/70 shadow"
                >
                    {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </div>

            {/* Mobile Dropdown */}
            {mobileMenuOpen && (
                <div className="absolute top-full right-2 mt-2 w-56 bg-white dark:bg-gray-800 shadow-lg rounded-xl md:hidden z-40">
                    <div className="flex flex-col p-2">
                        <button
                            className="px-4 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                            onClick={() => {
                                navigate("/");
                                setMobileMenuOpen(false);
                            }}
                        >
                            <Home size={16} className="inline mr-1" /> Home
                        </button>

                        <button
                            onClick={() =>
                                setTheme(theme === "dark" ? "light" : "dark")
                            }
                            className="px-4 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 transition"
                        >
                            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                            {theme === "dark" ? "Light Mode" : "Dark Mode"}
                        </button>

                        {!isAuthenticated ? (
                            <>
                                <button
                                    className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium shadow transition"
                                    onClick={() => {
                                        navigate("/login");
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    Login
                                </button>
                                <button
                                    className="px-4 py-2 rounded-lg bg-white/80 hover:bg-white text-purple-600 font-medium shadow transition"
                                    onClick={() => {
                                        navigate("/register");
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    Register
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    className="px-4 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                                    onClick={() => {
                                        navigate("/dashboard");
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    <User size={16} className="inline mr-1" /> Dashboard
                                </button>
                                <button
                                    className="px-4 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                                    onClick={() => {
                                        navigate("/history");
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    <History size={16} className="inline mr-1" /> History
                                </button>
                                <button
                                    className="px-4 py-2 text-left rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                                    onClick={() => {
                                        navigate("/changepassword");
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    <KeyRound size={16} className="inline mr-1" /> Change Password
                                </button>
                                <button
                                    className="px-4 py-2 text-left rounded-lg text-red-600 hover:bg-red-100 dark:hover:bg-red-700 transition"
                                    onClick={() => {
                                        handleLogout();
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    <LogOut size={16} className="inline mr-1" /> Logout
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
