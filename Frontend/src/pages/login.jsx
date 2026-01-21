import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import PasswordInput from "../components/passwordinput";
import { publicApi } from "../api/auth";
import { useDispatch } from "react-redux";
import { setCredentials } from "../features/auth/authslice";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [serverError, setServerError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const {
        register,
        handleSubmit,
        // setValue,
        // watch,
        formState: { errors },
    } = useForm();

    const loginMutation = useMutation({
        mutationFn: async (data) => {
            const res = await publicApi.post("/login/", data);
            return res.data;
        },

        onSuccess: (data) => {
            setServerError("");
            setSuccessMsg(data.msg || "Login successful!");

            // Save tokens so dashboard/profile API works
            localStorage.setItem("access", String(data.token.access) + "");

            // Save user & token in Redux
            dispatch(
                setCredentials({
                    user: { email: data.email, name: data.name },
                    token: data.token,
                })
            );


            // Redirect to dashboard after 2 seconds
            setTimeout(() => navigate("/dashboard"), 1000);
        },

        onError: (error) => {
            const backendError = error?.response?.data?.error;

            let formatted = "Login failed";

            if (backendError) {
                formatted = backendError; // Shows: "Email or password is incorrect"
            }

            setServerError(formatted);

            // Auto-hide error message after 5 sec
            setTimeout(() => setServerError(""), 5000);
        },
    });



    const onSubmit = (data) => {
        setServerError("");
        setSuccessMsg("");
        loginMutation.mutate(data);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            <div className="bg-white shadow-lg rounded-xl p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold text-center mb-6 text-gray-700">
                    Login to Your Account
                </h2>

                {/* Success Message */}
                {successMsg && (
                    <p className="bg-green-100 text-green-700 p-2 rounded mb-3 text-center">
                        {successMsg}
                    </p>
                )}

                {/* Error Message */}
                {serverError && (
                    <p className="bg-red-100 text-red-700 p-2 rounded mb-3 text-center">
                        {serverError}
                    </p>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Email */}
                    <div>
                        <label className="block text-gray-600 mb-1">Email Address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-400 outline-none"
                            {...register("email", { required: "Email is required" })}
                        />
                        {errors.email && (
                            <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                        )}
                    </div>

                    {/* Password */}
                    <div>
                        <label className="block text-gray-600 mb-1">Password</label>
                        <PasswordInput
                            register={register}
                            name="password"
                            rules={{ required: "Password is required" }}
                        />
                        {errors.password && (
                            <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
                        )}
                    </div>

                    {/* Forgot Password */}
                    <p className="text-right text-sm">
                        <a href="/sendmail" className="text-blue-600 hover:underline">
                            Forgot password?
                        </a>
                    </p>

                    {/* Login Button */}
                    <button
                        type="submit"
                        disabled={loginMutation.isPending}
                        className="w-full bg-blue-600 hover:bg-blue-700 transition text-white py-2 rounded-lg font-semibold shadow-md disabled:opacity-50"
                    >
                        {loginMutation.isPending ? "Logging in..." : "Login"}
                    </button>
                </form>

                <p className="text-center text-gray-500 text-sm mt-4">
                    Don't have an account?{" "}
                    <a href="/register" className="text-blue-600 hover:underline">
                        Create an account
                    </a>
                </p>
            </div>
        </div>
    );
}
