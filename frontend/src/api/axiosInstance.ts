import axios from "axios";
import { fetchAuthSession, signOut } from "aws-amplify/auth";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// ---- Request Interceptor ----
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ---- Response Interceptor ----
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 and not retried yet → try refreshing
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        // Use Amplify to fetch a fresh session
        const session = await fetchAuthSession();
        const newToken = session.tokens?.accessToken?.toString();

        if (newToken) {
          localStorage.setItem("accessToken", newToken);
          axiosInstance.defaults.headers.common[
            "Authorization"
          ] = `Bearer ${newToken}`;
          originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
          return axiosInstance(originalRequest); // retry the failed request
        }
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        // Refresh also failed → logout
        await signOut();
        localStorage.removeItem("accessToken");
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
