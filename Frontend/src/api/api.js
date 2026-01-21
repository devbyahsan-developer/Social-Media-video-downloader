import axios from "axios";
import { clearCredentials } from "../features/auth/authslice";
const API_URL = "http://localhost:8000";

export const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json"
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("access");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// 🔹 Handle expired token globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Token expired → logout
            clearCredentials();
            localStorage.removeItem("access"); // optional, but safe
        }
        return Promise.reject(error);
    }
);


export const fetchResolutions = async ({ url }) => {
    const response = await api.post("/resolutions/", { url });
    return response.data;
};

export const startDownload = async ({ url, resolution, watermark }) => {
    const response = await api.post("/download/", {
        url,
        resolution,
        watermark: !!watermark,
    });
    return response.data;
};

export const checkStatus = async (task_id) => {
    const response = await api.get(`/download/status/${task_id}/`);
    return response.data;
};

export const MyVideos = async () => {
    const response = await api.get(`/my-videos/`);
    return response.data;
};

export const deleteVideos = async (id) => {
    const response = await api.delete(`/my-videos/${id}/delete/`);
    return response.data;
};
