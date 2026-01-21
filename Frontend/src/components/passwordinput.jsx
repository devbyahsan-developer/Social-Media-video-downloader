import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordInput({ register, name, rules, placeholder = "Enter your password", ...rest }) {
    const [show, setShow] = useState(false);

    return (
        <div className="relative">
            <input
                type={show ? "text" : "password"}
                placeholder={placeholder}  // Default placeholder added
                className="w-full border px-3 py-2 rounded focus:ring-2 focus:ring-blue-400"
                {...register(name, rules)}
                {...rest}
            />

            <span
                onClick={() => setShow(!show)}
                className="absolute right-3 top-2 cursor-pointer text-gray-600"
            >
                {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </span>
        </div>
    );
}
