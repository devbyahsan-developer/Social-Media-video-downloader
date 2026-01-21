import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import PasswordInput from "../components/passwordinput";
import { passchangeApi } from "../api/auth";
export default function ChangePassword() {
    const {
        register,
        handleSubmit,
        reset,
        watch,
        formState: { errors },
    } = useForm();

    const navigate = useNavigate();

    const mutation = useMutation({
        mutationFn: (formdata) => passchangeApi(formdata),

        onSuccess: (data) => {
            console.log("Password changed successfully", data);
            reset();
            setTimeout(() => navigate("/login"), 2000);
        },

        onError: (error) => {
            console.error("Password change failed",
                error.response?.data || error.message
            );
        },
    });

    const onSubmit = (formdata) => {
        console.log("SUBMITTED DATA:", formdata);   // DEBUG: see what is sent
        mutation.mutate(formdata);
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <form
                onSubmit={handleSubmit(onSubmit)}
                className="bg-white shadow-md rounded-xl px-8 pt-6 pb-8 w-full max-w-md"
            >
                <h2 className="text-2xl font-bold text-center mb-6">Change Password</h2>

                {/* Old Password */}
                <div className="mb-4">
                    <label className="block text-gray-700 text-sm mb-2">
                        Old Password
                    </label>
                    <PasswordInput
                        placeholder="Enter old password"
                        register={register}
                        name="old_password"
                        rules={{
                            required: "Old password is required",
                            minLength: {
                                value: 1,    // FIX: allow any old password length
                                message: "Password must be at least 1 character",
                            },
                        }}
                    />
                    {errors.old_password && (
                        <p className="text-red-500 text-sm mt-1">
                            {errors.old_password.message}
                        </p>
                    )}
                </div>

                {/* New Password */}
                <div className="mb-4">
                    <label className="block text-gray-700 text-sm mb-2">
                        New Password
                    </label>
                    <PasswordInput
                        placeholder="Enter new password"
                        register={register}
                        name="password"
                        rules={{
                            required: "New password is required",
                            minLength: {
                                value: 6,
                                message: "Password must be at least 6 characters",
                            },
                        }}
                    />
                    {errors.password && (
                        <p className="text-red-500 text-sm mt-1">
                            {errors.password.message}
                        </p>
                    )}
                </div>

                {/* Confirm Password */}
                <div className="mb-4">
                    <label className="block text-gray-700 text-sm mb-2">
                        Confirm New Password
                    </label>
                    <PasswordInput
                        placeholder="Confirm new password"
                        register={register}
                        name="password2"
                        rules={{
                            required: "Please confirm your password",
                            validate: (value) =>
                                value === watch("password") ||
                                "Passwords do not match",
                        }}
                    />
                    {errors.password2 && (
                        <p className="text-red-500 text-sm mt-1">
                            {errors.password2.message}
                        </p>
                    )}
                </div>

                {/* Backend Errors */}
                {mutation.isError && (
                    <p className="text-red-500 text-sm mb-3">
                        {
                            mutation.error.response?.data?.error?.old_password ||
                            mutation.error.response?.data?.error?.new_password ||
                            mutation.error.response?.data?.error ||
                            "Password changing failed"
                        }
                    </p>
                )}

                {/* Success Message */}
                {mutation.isSuccess && (
                    <p className="text-green-600 text-sm mb-3">
                        Password changed successfully — redirecting...
                    </p>
                )}

                <div className="flex justify-center">
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg 
                                   hover:bg-blue-700 transition disabled:opacity-50"
                    >
                        {mutation.isPending ? "Updating..." : "Update"}
                    </button>
                </div>
            </form>
        </div>
    );
}
