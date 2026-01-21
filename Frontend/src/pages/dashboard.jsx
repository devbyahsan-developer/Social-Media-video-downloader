

import React, { useEffect, useState } from "react";
import { fetchProfile, deleteProfileApi } from "../api/auth";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const getProfile = async () => {
            try {
                const data = await fetchProfile(); // Returns ONLY logged-in user
                setUser(data);
            } catch (error) {
                console.error("Error fetching profile:", error);

                // Token invalid → redirect to login
                navigate("/login");
            }
        };

        getProfile();
    }, []);

    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete your account? This action cannot be undone."
        );

        if (!confirmDelete) return;

        try {
            setLoading(true);
            await deleteProfileApi();

            // clear auth data
            localStorage.clear();

            alert("Account deleted successfully");
            navigate("/login");
        } catch (error) {
            alert("Failed to delete account. Try again.");
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-900 text-white">
                <p className="text-lg animate-pulse">Loading dashboard...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            {/* Header */}
            <div className="bg-white shadow rounded-xl p-6 mb-8 text-center">
                <h2 className="text-3xl font-bold text-gray-800">
                    Welcome <span className="text-purple-600">{user.name}</span>
                </h2>
                <p className="mt-2 text-gray-500">Here are your profile details.</p>
            </div>

            {/* User Profile Card */}
            <div className="bg-white shadow rounded-xl p-6 max-w-lg mx-auto">
                <h3 className="text-xl font-semibold text-gray-700 mb-4">
                    Your Profile
                </h3>

                <div className="bg-purple-700 text-white p-6 rounded-xl shadow">
                    <h4 className="text-lg font-semibold mb-2">{user.name}</h4>
                    <p className="text-sm text-purple-200 mb-4">{user.email}</p>

                    <div className="flex gap-3">
                        <button
                            onClick={() => navigate("/update-profile")}
                            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-sm rounded-lg font-medium transition"
                        >
                            Update
                        </button>

                        <button
                            onClick={handleDelete}
                            disabled={loading}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-sm rounded-lg font-medium transition disabled:opacity-50"
                        >
                            {loading ? "Deleting..." : "Delete"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

