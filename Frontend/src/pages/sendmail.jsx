import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { requestPasswordReset } from "../api/auth"; // <-- using backend API function

export default function SendMail() {
    const [email, setEmail] = useState("");

    // React Query Mutation
    const mutation = useMutation({
        mutationFn: (emailData) => requestPasswordReset(emailData),
    });

    const handleSend = () => {
        if (!email) {
            alert("Please enter your email");
            return;
        }
        mutation.mutate({ email });
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-semibold text-center mb-4 text-gray-800">
                    Reset Your Password
                </h2>

                <p className="text-gray-600 text-center mb-4">
                    Enter your email address and we will send you a password reset link.
                </p>

                <input
                    type="email"
                    placeholder="Enter your email"
                    className="w-full border rounded-md px-3 py-2 mb-4 outline-none focus:ring-2 focus:ring-blue-500"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <button
                    onClick={handleSend}
                    disabled={mutation.isPending}
                    className={`w-full py-2 rounded-md text-white font-semibold transition ${mutation.isPending
                        ? "bg-blue-400 cursor-not-allowed"
                        : "bg-blue-600 hover:bg-blue-700"
                        }`}
                >
                    {mutation.isPending ? "Sending..." : "Send Reset Link"}
                </button>

                {/* Success Message */}
                {mutation.isSuccess && (
                    <p className="mt-4 text-green-600 text-center font-medium">
                        {mutation.data.msg || "Email sent successfully!"}
                    </p>
                )}

                {/* Error Message */}
                {mutation.isError && (
                    <p className="mt-4 text-red-600 text-center font-medium">
                        {
                            mutation.error?.response?.data?.email?.[0] ||
                            mutation.error?.response?.data?.message ||
                            mutation.error?.response?.data?.detail ||
                            "Failed to send reset email"
                        }
                    </p>
                )}

            </div>
        </div>
    );
}
