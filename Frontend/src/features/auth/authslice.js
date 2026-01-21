import { createSlice } from "@reduxjs/toolkit";

const savedToken = localStorage.getItem("access");

const initialState = {
    user: null,
    token: savedToken || null,
    isAuthenticated: !!savedToken,
};

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        setCredentials: (state, action) => {
            const { user, token } = action.payload;

            state.user = user;
            state.token = token.access;   // store access token only
            state.isAuthenticated = true;

            // FIX: Save ONLY access token!
            localStorage.setItem("access", token.access);
        },

        clearCredentials: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            localStorage.removeItem("access");
        },
    },
});

export const { setCredentials, clearCredentials } = authSlice.actions;
export const authReducer = authSlice.reducer;
