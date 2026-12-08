import axios from "axios";
import { BASE_URL_SERVER } from "../constants";
import { clearAuthStorage } from "@/lib/auth-session";

const customAxios = axios.create({
    baseURL: BASE_URL_SERVER,
    timeout: 10000
});

customAxios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("accessToken");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

customAxios.interceptors.response.use(
    (response) => {
        return response;
    },
    (error)  => {
        if (error.response && error.response.status === 406) {
            // Session expired: drop the saved login but keep the last page,
            // so the user returns to it after signing in again.
            clearAuthStorage();
            window.location.href = "/";
        }
        
        return Promise.reject(error);
    }
);

export default customAxios;