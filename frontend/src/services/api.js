import axios from "axios";

// "/api" is relative, so the browser asks the same address that served the page.
// Vite forwards it to the backend on port 5000.
const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// Runs before every request: adds the token if the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadToken = Boolean(localStorage.getItem("token"));
    const isLoginRequest = error.config?.url?.includes("/auth/login");

    // The session ended (expired or account deactivated): go to Login
    if (status === 401 && hadToken && !isLoginRequest) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }

    // The server says this password must be changed first
    if (status === 403 && error.response?.data?.code === "PASSWORD_CHANGE_REQUIRED") {
      const saved = localStorage.getItem("user");
      if (saved) {
        const user = JSON.parse(saved);
        user.must_change_password = true;
        localStorage.setItem("user", JSON.stringify(user));
      }
      window.location.href = "/change-password";
    }

    return Promise.reject(error);
  }
);

export default api;