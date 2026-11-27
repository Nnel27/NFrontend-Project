import { CONFIG } from "./config";

export type UserRole = "student" | "teacher" | "admin";

const ROLE_STORAGE_KEY = "userRole";
const USER_CODE_STORAGE_KEY = "userCode";

export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);

  if (!token || token === "undefined" || token === "null") {
    return null;
  }
  return token;
};

const decodeJwtPayload = (): Record<string, any> | null => {
  const token = getAccessToken();
  if (!token) return null;

  try {
    const payloadBase64 = token.split(".")[1];
    if (!payloadBase64) return null;
    const base64 = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
};

export const getUserCode = (): string | null => {
  const decoded = decodeJwtPayload();
  const jwtUserCode = decoded?.user_id ?? decoded?.username;
  if (jwtUserCode) return String(jwtUserCode);

  if (typeof window !== "undefined") {
    return localStorage.getItem(USER_CODE_STORAGE_KEY);
  }
  return null;
};

export const getUserRole = (): UserRole | null => {
  const decoded = decodeJwtPayload();
  const jwtRole = decoded?.role ?? decoded?.userRole;
  if (jwtRole) { return String(jwtRole).toLowerCase() as UserRole;
  }

  if (typeof window !== "undefined") {
    const storedRole = localStorage.getItem(ROLE_STORAGE_KEY);
    if (storedRole) return storedRole as UserRole;
  }
  return null;
};

export const setTokens = (accessToken?: string, refreshToken?: string, role?: UserRole, userCode?: string): void => {
  if (typeof window === "undefined") return;

  if (accessToken && accessToken !== "undefined" && accessToken !== "null") {
    localStorage.setItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  } else {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
  }

  if (refreshToken && refreshToken !== "undefined" && refreshToken !== "null") {
    localStorage.setItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  } else {
    localStorage.removeItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
  }

  if (role) localStorage.setItem(ROLE_STORAGE_KEY, role);
  if (userCode) localStorage.setItem(USER_CODE_STORAGE_KEY, userCode);
};

export const clearTokens = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CONFIG.STORAGE_KEYS.ACCESS_TOKEN);
  localStorage.removeItem(CONFIG.STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(ROLE_STORAGE_KEY);
  localStorage.removeItem(USER_CODE_STORAGE_KEY);
};

export const isAuthenticated = (): boolean => {
  return !!getAccessToken();
};