// src/store/authStore.js
import { create } from "zustand";

const loadInitial = () => {
  try {
    const accessToken = localStorage.getItem("wb_accessToken");
    const refreshToken = localStorage.getItem("wb_refreshToken");
    const user = JSON.parse(localStorage.getItem("wb_user") || "null");
    return {
      accessToken: accessToken || null,
      refreshToken: refreshToken || null,
      user: user || null,
      isAuthenticated: !!accessToken,
    };
  } catch {
    return { accessToken: null, refreshToken: null, user: null, isAuthenticated: false };
  }
};

export const useAuthStore = create((set) => ({
  ...loadInitial(),
  login: (user, accessToken, refreshToken) => {
    localStorage.setItem("wb_accessToken", accessToken || "");
    localStorage.setItem("wb_refreshToken", refreshToken || "");
    localStorage.setItem("wb_user", JSON.stringify(user || null));
    set({ user, accessToken, refreshToken, isAuthenticated: !!accessToken });
  },
  logout: () => {
    localStorage.removeItem("wb_accessToken");
    localStorage.removeItem("wb_refreshToken");
    localStorage.removeItem("wb_user");
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
  },
  setAccessToken: (token) => {
    localStorage.setItem("wb_accessToken", token || "");
    set({ accessToken: token, isAuthenticated: !!token });
  },
}));
