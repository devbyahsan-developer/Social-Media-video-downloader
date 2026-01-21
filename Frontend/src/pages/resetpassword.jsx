import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { confirmPasswordReset } from "../api/auth";
import PasswordInput from "../components/passwordinput";
export default function ResetPassword() {
    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm();
    const { uid, token } = useParams();
    const navigate = useNavigate();

    const mutation = useMutation({
        mutationFn: (formdata) => confirmPasswordReset(uid, token, formdata),
        onSuccess: (data) => {
            console.log("Password reset success:", data);
            setTimeout(() => {
                navigate("/login");
            }, 2000);
        },
        onError: (error) => {
            console.error("Password reset failed", error.response?.data || error.message);
        },
    });

    const onSubmit = (formdata) => {
        mutation.mutate(formdata);
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
            <div className="w-full max-w-md bg-white dark:bg-gray-800 shadow-md rounded-xl px-8 pt-6 pb-8">
                <h1 className="text-2xl font-bold text-center mb-6 dark:text-white">
                    Reset Password
                </h1>

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    {/* New Password */}
                    <div className="mb-4">
                        <label
                            htmlFor="new_password"
                            className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                        >
                            New Password
                        </label>
                        <PasswordInput
                            placeholder="Enter new password"
                            register={register}
                            name="new_password"
                            rules={{
                                required: "Password is required",
                                minLength: {
                                    value: 6,
                                    message: "Password must be at least 6 characters",
                                },
                            }}
                        />
                        {errors.new_password && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.new_password.message}
                            </p>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div className="mb-4">
                        <label
                            htmlFor="confirm_password"
                            className="block text-gray-700 dark:text-gray-300 text-sm mb-2"
                        >
                            Confirm New Password
                        </label>
                        <PasswordInput
                            placeholder="Confirm new password"
                            register={register}
                            name="confirm_password"
                            rules={{
                                required: "Please confirm your password",
                                validate: (value) =>
                                    value === watch("new_password") || "Passwords do not match",
                            }}
                        />
                        {errors.confirm_password && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.confirm_password.message}
                            </p>
                        )}
                    </div>

                    {/* Error / Success Messages */}
                    {mutation.isError && (
                        <p className="text-red-500 mb-2">
                            {mutation.error.response?.data?.token?.[0] ||
                                mutation.error.response?.data?.uid?.[0] ||
                                "Reset password failed"}
                        </p>
                    )}
                    {mutation.isSuccess && (
                        <p className="text-green-600 mb-2">
                            {mutation.data.message || "Password reset successfully"}
                        </p>
                    )}

                    {/* Submit Button */}
                    <div className="flex justify-center">
                        <button
                            type="submit"
                            className="bg-blue-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-blue-700 transition"
                        >
                            Save
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
