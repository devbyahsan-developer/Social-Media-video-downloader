import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MyVideos, deleteVideos } from "../api/api";

export default function History() {
    const queryClient = useQueryClient();
    const [deletingId, setDeletingId] = useState(null);

    const { data: downloads = [], isLoading, error } = useQuery({
        queryKey: ["myVideos"],
        queryFn: MyVideos,
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => deleteVideos(id),
        onMutate: async (id) => {
            await queryClient.cancelQueries(["myVideos"]);
            setDeletingId(id);

            const previous = queryClient.getQueryData(["myVideos"]);
            queryClient.setQueryData(["myVideos"], (old = []) =>
                old.filter((v) => v.id !== id)
            );

            return { previous };
        },
        onError: (err, id, context) => {
            queryClient.setQueryData(["myVideos"], context?.previous ?? []);
            setDeletingId(null);

            const msg =
                err?.response?.data?.detail ||
                err?.response?.data?.error ||
                err?.message ||
                "Delete failed";

            alert(msg);
        },
        onSettled: () => {
            queryClient.invalidateQueries(["myVideos"]);
            setDeletingId(null);
        },
    });

    const handleDelete = (id) => {
        if (!window.confirm("Delete this video? This action cannot be undone.")) return;
        deleteMutation.mutate(id);
    };

    if (isLoading) {
        return <p className="text-gray-500 dark:text-gray-400">Loading your videos...</p>;
    }

    if (error) {
        return <p className="text-red-500">Failed to load videos.</p>;
    }

    return (
        <div className="p-4">
            {downloads.length > 0 && (
                <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
                    Your Downloads videos will automatically deleted after 7 days
                </h2>
            )}

            {downloads.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400">No downloads yet.</p>
            ) : (
                <div className="grid gap-4">
                    {downloads.map((video) => (
                        <div
                            key={video.id}
                            className="relative bg-white dark:bg-gray-800 shadow-md rounded-xl p-4 flex gap-4 items-start"
                        >
                            {/* DELETE BUTTON */}
                            <button
                                onClick={() => handleDelete(video.id)}
                                disabled={deletingId === video.id}
                                className={`absolute top-2 right-2 text-gray-400 hover:text-red-600 text-xl ${deletingId === video.id
                                    ? "opacity-50 cursor-not-allowed"
                                    : ""
                                    }`}
                            >
                                ×
                            </button>

                            {/* CLICKABLE THUMBNAIL (opens video in new tab) */}
                            <a href={video.original_url} target="_blank" rel="noopener noreferrer">
                                <img
                                    src={
                                        video.thumbnail ||
                                        "https://via.placeholder.com/200x120?text=No+Thumbnail"
                                    }
                                    alt={video.title}
                                    className="w-40 h-24 rounded-lg object-cover cursor-pointer hover:opacity-80 transition"
                                />
                            </a>

                            <div className="flex-1">
                                <h3 className="font-semibold text-gray-800 dark:text-white">
                                    {video.title}
                                </h3>

                                {/* Video Info */}
                                <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
                                    {video.resolution ? `${video.resolution} · ` : ""}
                                    {video.created_at
                                        ? new Date(video.created_at).toLocaleString()
                                        : ""}
                                </p>

                                {/* DIRECT VIDEO LINK */}
                                <a
                                    href={video.original_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {video.original_url}
                                </a>

                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
