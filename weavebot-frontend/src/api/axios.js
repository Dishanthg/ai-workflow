// src/api/axios.js
import { useAuthStore } from "../store/authStore.js";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error, token = null) => {
  pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  pendingQueue = [];
};

const buildUrl = (path) => {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
};

const parseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const request = async (method, path, body, options = {}) => {
  const token = useAuthStore.getState().accessToken;
  const headers = { ...(options.headers || {}) };
  const isFormData = body instanceof FormData;

  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const config = { method, headers };
  if (body !== undefined) {
    config.body = isFormData ? body : JSON.stringify(body);
  }

  let response = await fetch(buildUrl(path), config);
  if (response.status === 401 && !path.includes("/auth/refresh")) {
    if (isRefreshing) {
      const tokenPromise = new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      });
      const newToken = await tokenPromise;
      headers.Authorization = `Bearer ${newToken}`;
      response = await fetch(buildUrl(path), { ...config, headers });
    } else {
      isRefreshing = true;
      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        const refreshResponse = await fetch(buildUrl("/auth/refresh"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
        const refreshData = await parseBody(refreshResponse);
        if (!refreshResponse.ok) throw refreshData;
        const newToken = refreshData.accessToken || refreshData.access_token;
        useAuthStore.getState().setAccessToken(newToken);
        processQueue(null, newToken);
        headers.Authorization = `Bearer ${newToken}`;
        response = await fetch(buildUrl(path), { ...config, headers });
      } catch (error) {
        processQueue(error, null);
        useAuthStore.getState().logout();
        if (typeof window !== "undefined") window.location.href = "/login";
        throw error;
      } finally {
        isRefreshing = false;
      }
    }
  }

  const data = await parseBody(response);
  if (!response.ok) {
    const error = { response: { status: response.status, data }, message: data?.detail || data?.message || "Request failed" };
    throw error;
  }

  return { data };
};

const api = {
  get: (path, options) => request("GET", path, undefined, options),
  post: (path, body, options) => request("POST", path, body, options),
  put: (path, body, options) => request("PUT", path, body, options),
  delete: (path, options) => request("DELETE", path, undefined, options),
};

export default api;
