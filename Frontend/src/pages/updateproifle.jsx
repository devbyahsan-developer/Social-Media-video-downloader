import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { fetchProfile, updateProfileApi } from "../api/auth";

export default function UpdateProfile() {
    const navigate = useNavigate();
    const [serverError, setServerError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm();

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const data = await fetchProfile();

                setValue("name", data.name || "");
                setValue("email", data.email || "");
            } catch (error) {
                navigate("/login");
            }
        };

        loadProfile();
    }, []);

    // 🔹 Update Profile Mutation
    const mutation = useMutation({
        mutationFn: updateProfileApi,

        onSuccess: (data) => {
            setServerError("");
            setSuccessMsg(data.msg || "Profile updated successfully");

            setTimeout(() => {
                navigate("/dashboard");
            }, 1500);
        },

        onError: (error) => {
            const backendErrors = error?.response?.data;

            let formatted = "Failed to update profile";

            if (backendErrors?.email?.length > 0) {
                formatted = backendErrors.email[0];
            } else if (typeof backendErrors === "string") {
                formatted = backendErrors;
            }

            setServerError(formatted);

            setTimeout(() => setServerError(""), 5000);
        },
    });

    const onSubmit = (data) => {
        setServerError("");
        setSuccessMsg("");
        mutation.mutate(data);
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 px-4">
            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold text-center mb-6 text-gray-700 dark:text-white">
                    Update Profile
                </h2>

                {/* Success Message */}
                {successMsg && (
                    <p className="bg-green-100 text-green-700 p-2 rounded mb-3 text-center">
                        {successMsg}
                    </p>
                )}

                {/* Backend Error */}
                {serverError && (
                    <p className="bg-red-100 text-red-700 p-2 rounded mb-3 text-center">
                        {serverError}
                    </p>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

                    {/*  Name */}
                    <div>
                        <label className="block text-gray-600 dark:text-gray-300 mb-1">
                            FullName
                        </label>
                        <input
                            type="text"
                            className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-400 outline-none"
                            {...register("name", {
                                required: "Name is required",
                            })}
                        />
                        {errors.name && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.name.message}
                            </p>
                        )}
                    </div>



                    {/* Email */}
                    <div>
                        <label className="block text-gray-600 dark:text-gray-300 mb-1">
                            Email Address
                        </label>
                        <input
                            type="email"
                            className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-400 outline-none"
                            {...register("email", {
                                required: "Email is required",
                            })}
                        />
                        {errors.email && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.email.message}
                            </p>
                        )}
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="w-full bg-purple-600 hover:bg-purple-700 transition text-white py-2 rounded-lg font-semibold shadow-md disabled:opacity-50"
                    >
                        {mutation.isPending ? "Updating..." : "Update Profile"}
                    </button>
                </form>
            </div>
        </div>
    );
}
