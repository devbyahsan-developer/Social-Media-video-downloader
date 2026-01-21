import axios from "axios";

const API_URL = "http://localhost:8000";

// Public API (no auth required)
export const publicApi = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Authenticated API
export const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("access");
    console.log("Token being sent:", token);

    if (token && token !== "undefined" && token !== "null") {
        config.headers.Authorization = `Bearer ${token}`;
    } else {
        console.warn("NO TOKEN AVAILABLE — request is unauthenticated");
    }

    return config;
});

// ===============================
// 🔹 AUTH APIs
// ===============================
export const UserRegistration = async (userdata) => {
    const response = await publicApi.post("/reg/", userdata);
    return response.data;
};

export const UserLogin = async (userdata) => {
    const response = await publicApi.post("/login/", userdata);
    return response.data;
};

export const passchangeApi = async (userdata) => {
    const response = await api.post("/passchange/", userdata);
    return response.data;
};

export const fetchProfile = async () => {
    const response = await api.get("/profile/");
    return response.data;
};
// 🔹 UPDATE PROFILE
export const updateProfileApi = async (data) => {
    const response = await api.put("/profile/", data);
    return response.data;
};

// 🔹 DELETE PROFILE
export const deleteProfileApi = async () => {
    const response = await api.delete("/profile/");
    return response.data;
};



// 🔹 PASSWORD RESET APIs



export const requestPasswordReset = async (emailData) => {
    const response = await publicApi.post("/password-reset/", emailData);
    return response.data;
};

export const confirmPasswordReset = async (uid, token, newPasswordData) => {
    const response = await publicApi.post(
        `/password-reset-confirm/${uid}/${token}/`,
        newPasswordData
    );
    return response.data;
};
