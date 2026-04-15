import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:3001/api",
});

// 🔐 Attach token (with Bearer prefix)
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// 🚨 AUTO LOGOUT IF TOKEN EXPIRED (no infinite reload loop)
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      console.log("🔴 Token expired → logging out");

      // prevent infinite redirect loop
      if (window.location.pathname !== "/login") {
        localStorage.clear();

        // use replace instead of href (clean redirect)
        window.location.replace("/login");
      }
    }

    return Promise.reject(err);
  }
);

export default API;