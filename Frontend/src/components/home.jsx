


import { useEffect, useState, useRef } from "react";
import { X, Clipboard, Download, Loader2 } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { fetchResolutions, startDownload, checkStatus } from "../api/api";

//  SUPPORTED PLATFORM REGEX
const PLATFORM_REGEX =
    /(youtube\.com|youtu\.be|facebook\.com|tiktok\.com|x\.com|twitter\.com)/i;

//  helper
const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h}h ${m}m ${s}s`;
};

export default function Home() {
    const [messages, setMessages] = useState({ success: "", error: "" });
    const [form, setForm] = useState({ link: "", resolution: "", watermark: false });
    const [isProcessing, setIsProcessing] = useState(false);

    //  countdown state
    const [retrySeconds, setRetrySeconds] = useState(0);
    const timerRef = useRef(null);

    const { data, isFetching, refetch } = useQuery({
        queryKey: ["resolutions", form.link],
        queryFn: () => fetchResolutions({ url: form.link }),
        enabled: false,
    });

    // validate link + fetch resolutions
    useEffect(() => {
        if (!form.link) {
            setMessages({ success: "", error: "" });
            return;
        }

        if (!PLATFORM_REGEX.test(form.link)) {
            setMessages({
                success: "",
                error:
                    "Invalid video link. Please enter a valid YouTube, Facebook, TikTok, or X (Twitter) link.",
            });
            return;
        }

        setMessages({ success: "", error: "" });
        const timer = setTimeout(() => refetch(), 1000);
        return () => clearTimeout(timer);

    }, [form.link, refetch]);

    //  countdown effect
    useEffect(() => {
        if (retrySeconds <= 0) {
            clearInterval(timerRef.current);
            return;
        }

        timerRef.current = setInterval(() => {
            setRetrySeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    setMessages({ success: "", error: "" });
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timerRef.current);
    }, [retrySeconds]);

    const { mutate: startTask, isPending } = useMutation({
        mutationFn: startDownload,

        onError: (error) => {
            setIsProcessing(false);

            if (error?.response?.status === 429) {
                const seconds = Number(
                    error.response.data?.retry_after_seconds || 0);

                setRetrySeconds(seconds);
                console.log("Throttle data:", error.response.data);

                setMessages({
                    success: "",
                    error: error.response.data?.message ||
                        `Daily limit reached. Try again in ${formatTime(seconds)}.`,

                });

                return;
            }

            const errorMsg =
                error?.response?.data?.error ||
                "Invalid video link. Please enter a valid supported link.";

            setMessages({ success: "", error: errorMsg });
        },


        onSuccess: async (res) => {
            if (!res.task_id) return;

            setMessages({ success: "Download started...", error: "" });
            setIsProcessing(true);

            const checkStatusLoop = async () => {
                try {
                    const status = await checkStatus(res.task_id);

                    if (status.state === "SUCCESS") {
                        window.location.href =
                            `http://localhost:8000/download/file/${status.filename}`;

                        setMessages({
                            success: "Download completed!",
                            error: "",
                        });

                        setIsProcessing(false);

                        setTimeout(() => {
                            setForm({ link: "", resolution: "", watermark: false });
                            setMessages({ success: "", error: "" });
                        }, 5000);

                    } else if (status.state === "FAILURE") {
                        setMessages({ success: "", error: status.error });
                        setIsProcessing(false);
                    } else {
                        setTimeout(checkStatusLoop, 2000);
                    }
                } catch {
                    setMessages({ success: "", error: "Status check failed" });
                    setIsProcessing(false);
                }
            };

            checkStatusLoop();
        },
    });

    const handleDownload = () => {
        if (!form.link || !form.resolution || retrySeconds > 0) return;
        setMessages({ success: "", error: "" });
        startTask({
            url: form.link,
            resolution: form.resolution,
            watermark: form.watermark,
        });
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setForm(prev => ({ ...prev, link: text }));
        } catch {
            setMessages({ success: "", error: "Cannot access clipboard" });
        }
    };

    const isValidLink = PLATFORM_REGEX.test(form.link);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-500 via-pink-500 to-blue-500 p-4">
            <main className="w-full max-w-md bg-white/80 backdrop-blur-lg shadow-xl rounded-2xl p-6 flex flex-col items-center gap-4">

                <h2 className="text-2xl font-bold text-center">
                    Video Downloader 🚀
                </h2>

                {/* INPUT */}
                <div className="relative w-full">
                    <input
                        type="text"
                        value={form.link}
                        onChange={(e) =>
                            setForm(prev => ({ ...prev, link: e.target.value }))
                        }
                        placeholder="Paste video link..."
                        className={`w-full pr-16 px-3 py-3 rounded-xl border focus:ring-2 focus:outline-none bg-white
                            ${form.link && !isValidLink
                                ? "border-red-500 focus:ring-red-400"
                                : "border-gray-300 focus:ring-purple-500"
                            }`}
                    />

                    {form.link ? (
                        <button
                            onClick={() =>
                                setForm({ link: "", resolution: "", watermark: false })
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-500"
                        >
                            <X size={20} />
                        </button>
                    ) : (
                        <button
                            onClick={handlePaste}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-purple-600"
                        >
                            <Clipboard size={20} />
                        </button>
                    )}
                </div>

                {/* LOADING */}
                {isFetching && (
                    <div className="flex items-center gap-2 text-blue-500">
                        <Loader2 className="animate-spin" size={16} />
                        Fetching resolutions...
                    </div>
                )}

                {/* RESOLUTIONS */}
                {data?.available_resolutions?.length > 0 && (
                    <select
                        value={form.resolution}
                        onChange={(e) =>
                            setForm(prev => ({ ...prev, resolution: e.target.value }))
                        }
                        className="w-full px-4 py-3 border rounded-xl bg-white focus:ring-2 focus:ring-green-500"
                    >
                        <option value="">Select Resolution</option>
                        {data.available_resolutions.map((res) => (
                            <option key={res} value={res}>{res}</option>
                        ))}
                    </select>
                )}

                {/* WATERMARK */}
                {data?.has_watermark_option && (
                    <label className="flex items-center gap-2 w-full">
                        <input
                            type="checkbox"
                            checked={form.watermark}
                            onChange={(e) =>
                                setForm(prev => ({
                                    ...prev,
                                    watermark: e.target.checked,
                                }))
                            }
                        />
                        Download with watermark
                    </label>
                )}

                {/* DOWNLOAD BUTTON */}
                {form.link && form.resolution && (
                    <button
                        onClick={handleDownload}
                        disabled={!isValidLink || isPending || isProcessing || retrySeconds > 0}
                        className="w-full py-3 rounded-xl font-medium shadow-lg transition bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white flex gap-2 items-center justify-center"
                    >
                        {(isPending || isProcessing) ? (
                            <>
                                <Loader2 className="animate-spin" size={20} />
                                {isPending ? "Starting..." : "Processing..."}
                            </>
                        ) : retrySeconds > 0 ? (
                            `Try again in ${formatTime(retrySeconds)}`
                        ) : (
                            <>
                                <Download size={20} />
                                Download ({form.resolution})
                            </>
                        )}
                    </button>
                )}

                {/* MESSAGES */}
                {messages.success && (
                    <div className="text-green-600 text-center">
                        {messages.success}
                    </div>
                )}

                {messages.error && (
                    <div className="text-red-600 text-center">
                        {messages.error}
                    </div>
                )}

            </main>
        </div>
    );
}
