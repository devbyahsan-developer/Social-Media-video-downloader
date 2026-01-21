import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { UserRegistration } from "../api/auth";
import PasswordInput from "../components/passwordinput";
import { useState } from "react";

export default function Registration() {
    const [serverError, setServerError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors },
    } = useForm();

    const mutation = useMutation({
        mutationFn: UserRegistration,

        onSuccess: (data) => {
            setServerError("");
            setSuccessMsg(data.msg || "Registration successful");

            setTimeout(() => setSuccessMsg(""), 2000);

            setTimeout(() => reset(), 3000);
        },

        onError: (error) => {
            const backendError = error?.response?.data?.error;

            let formatted = "Registration failed. Try again.";

            // Case 1 → Email already exists
            if (backendError?.email?.length > 0) {
                formatted = backendError.email[0];
            }

            // Case 2 → Password mismatch
            else if (backendError?.password2?.length > 0) {
                formatted = backendError.password2[0];
            }

            // Case 3 → direct string error message
            else if (typeof backendError === "string") {
                formatted = backendError;
            }

            setServerError(formatted);

            // Hide error after 5 seconds
            setTimeout(() => setServerError(""), 5000);
        },
    });

    const onSubmit = (data) => {
        setServerError("");
        setSuccessMsg("");
        mutation.mutate(data);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            <div className="bg-white shadow-lg rounded-xl p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold text-center mb-6 text-gray-700">
                    Create Your Account
                </h2>

                {/* Success Message */}
                {successMsg && (
                    <p className="bg-green-100 text-green-700 p-2 rounded mb-3 text-center">
                        {successMsg}
                    </p>
                )}

                {/* Backend Error Message */}
                {serverError && (
                    <p className="bg-red-100 text-red-700 p-2 rounded mb-3 text-center">
                        {serverError}
                    </p>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

                    {/* Full Name */}
                    <div>
                        <label className="block text-gray-600 mb-1">Full Name</label>
                        <input
                            type="text"
                            placeholder="Enter your name"
                            className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-400 outline-none"
                            {...register("name", { required: "Name is required" })}
                        />
                        {errors.name && (
                            <p className="text-red-500 text-sm mt-1">{errors.name.message}</p>
                        )}
                    </div>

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

                        {/* Frontend Check → Minimum 6 characters */}
                        {watch("password") && watch("password").length < 6 && (
                            <p className="text-red-500 text-sm mt-1">
                                Password must be at least 6 characters
                            </p>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label className="block text-gray-600 mb-1">Confirm Password</label>

                        <PasswordInput
                            register={register}
                            name="password2"
                            rules={{ required: "Password is required" }}
                        />
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="w-full bg-blue-600 hover:bg-blue-700 transition text-white py-2 rounded-lg font-semibold shadow-md disabled:opacity-50"
                    >
                        {mutation.isPending ? "Registering..." : "Create Account"}
                    </button>
                </form>

                <p className="text-center text-gray-500 text-sm mt-4">
                    Already have an account?{" "}
                    <a href="/login" className="text-blue-600 hover:underline">
                        Login here
                    </a>
                </p>
            </div>
        </div>
    );
}
