import axios from "axios";
import { getToken, clearToken } from "./auth.js";

// One place that talks to the backend. Every request carries the login token.
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3001/api",
});

api.interceptors.request.use((config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// If the server says the token is missing, wrong or expired, log out and go to the sign-in page.
// A failed sign-in also returns 401, so that one is left for the sign-in form to show.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && error.config?.url !== "/signin") {
            clearToken();
            window.location.assign("/signin");
        }
        return Promise.reject(error);
    }
);
