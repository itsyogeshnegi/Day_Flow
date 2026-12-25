import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: any;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number = 500, data?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export interface ApiRequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  signal?: any;
}

export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // Strict 24-hour mobile session
const SESSION_EXPIRY_KEY = "dayflow_session_expires_at";

export class ApiClient {
  private static cachedBaseUrl: string | null = null;
  private static manualToken: string | null = null;
  private static onSessionExpiredCallback: (() => void) | null = null;

  static setToken(token: string | null) {
    this.manualToken = token;
  }

  static setBaseUrl(url: string | null) {
    if (!url) {
      this.cachedBaseUrl = null;
      return;
    }
    const trimmed = url.replace(/\/+$/, "");
    this.cachedBaseUrl = trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
  }

  static getOriginUrl(): string {
    return this.getBaseUrl().replace(/\/api\/v1\/?$/, "");
  }

  static async getToken(): Promise<string | null> {
    if (this.manualToken) return this.manualToken;
    try {
      const token =
        (await SecureStore.getItemAsync("clerk-session-token")) ||
        (await SecureStore.getItemAsync("__clerk_client_jwt"));
      return token && token !== "null" && token !== "undefined" ? token : null;
    } catch {
      return null;
    }
  }

  static async login(email: string, password: string): Promise<{
    userId: string;
    email: string;
    name: string;
    role: string;
    sessionExpiresAt?: number;
  }> {
    const origin = this.getOriginUrl();
    const res = await fetch(`${origin}/api/auth/mobile/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: email.trim(), password }),
    });

    const json: any = await res.json().catch(() => null);
    if (!res.ok || !json?.success) {
      const msg = json?.error || json?.message || `Sign in failed (HTTP ${res.status})`;
      throw new ApiError(msg, res.status, json);
    }

    let token: string | null = json?.data?.token || null;
    if (!token) {
      const setCookie = res.headers.get("set-cookie") || "";
      const match = setCookie.match(/dayflow_session=([^;,\s]+)/);
      if (match?.[1]) {
        token = match[1];
      }
    }

    if (!token) {
      throw new ApiError(
        "Signed in, but the server did not return a mobile session token. Please deploy the latest backend update.",
        500,
        json
      );
    }

    this.manualToken = token;
    await SecureStore.setItemAsync("clerk-session-token", token);
    await this.recordSessionStart(json?.data?.sessionExpiresAt);
    return json.data;
  }

  static onSessionExpired(cb: (() => void) | null) {
    this.onSessionExpiredCallback = cb;
  }

  static async recordSessionStart(expiresAtMs?: number): Promise<void> {
    const expiry = expiresAtMs && expiresAtMs > Date.now()
      ? Math.min(expiresAtMs, Date.now() + SESSION_MAX_AGE_MS)
      : Date.now() + SESSION_MAX_AGE_MS;
    try {
      await SecureStore.setItemAsync(SESSION_EXPIRY_KEY, String(expiry));
    } catch {
      // ignore storage errors
    }
  }

  static async clearSession(): Promise<void> {
    this.manualToken = null;
    try {
      await Promise.all([
        SecureStore.deleteItemAsync("clerk-session-token"),
        SecureStore.deleteItemAsync("__clerk_client_jwt"),
        SecureStore.deleteItemAsync(SESSION_EXPIRY_KEY),
      ]);
    } catch {
      // ignore
    }
  }

  static async isSessionExpired(): Promise<boolean> {
    try {
      const raw = await SecureStore.getItemAsync(SESSION_EXPIRY_KEY);
      if (!raw) return false;
      const exp = Number(raw);
      return Number.isFinite(exp) && Date.now() >= exp;
    } catch {
      return false;
    }
  }

  static getBaseUrl(): string {
    if (this.cachedBaseUrl) return this.cachedBaseUrl;

    const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL || process.env.EXPO_PUBLIC_API_URL;
    if (envUrl) {
      const trimmed = envUrl.replace(/\/+$/, "");
      this.cachedBaseUrl = trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
      return this.cachedBaseUrl;
    }

    const configUrl = Constants.expoConfig?.extra?.apiUrl;
    if (configUrl) {
      const trimmed = String(configUrl).replace(/\/+$/, "");
      this.cachedBaseUrl = trimmed.endsWith("/api/v1") ? trimmed : `${trimmed}/api/v1`;
      return this.cachedBaseUrl;
    }

    // Auto-detect host machine IP from Expo hostUri when running on a physical device over Wi-Fi
    const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
    if (hostUri) {
      const ip = String(hostUri).split(":")[0];
      if (ip && ip !== "localhost" && ip !== "127.0.0.1") {
        this.cachedBaseUrl = `http://${ip}:3000/api/v1`;
        return this.cachedBaseUrl;
      }
    }

    // Default by platform: 10.0.2.2 is Android emulator's loopback alias to host machine
    const defaultHost = Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000";
    this.cachedBaseUrl = `${defaultHost}/api/v1`;
    return this.cachedBaseUrl;
  }

  private static async getAuthHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (this.manualToken) {
      headers["Authorization"] = `Bearer ${this.manualToken}`;
      return headers;
    }

    try {
      // 1. Try saved Clerk session token or client JWT
      const token =
        (await SecureStore.getItemAsync("clerk-session-token")) ||
        (await SecureStore.getItemAsync("__clerk_client_jwt"));

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      } else {
        // In local development / demo mode, identify with default user
        headers["x-user-id"] = "user_dayflow_demo_default";
      }
    } catch {
      headers["x-user-id"] = "user_dayflow_demo_default";
    }

    return headers;
  }

  private static async request<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<T> {
    if (await this.isSessionExpired()) {
      await this.clearSession();
      this.onSessionExpiredCallback?.();
      throw new ApiError("Your 24-hour session has ended. Please sign in again.", 401);
    }

    const baseUrl = this.getBaseUrl();
    const url = endpoint.startsWith("http")
      ? endpoint
      : `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

    const authHeaders = await this.getAuthHeaders();
    const isRemoteV1 =
      url.startsWith("https://") && url.includes("/api/v1");
    if (isRemoteV1 && !authHeaders["Authorization"]) {
      this.onSessionExpiredCallback?.();
      throw new ApiError("Please sign in to connect to DayFlow.", 401);
    }

    const headers = {
      ...authHeaders,
      ...(options.headers as Record<string, string>),
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const contentType = response.headers.get("content-type") || "";
      let json: any = null;

      if (contentType.includes("application/json")) {
        json = await response.json();
      } else {
        const text = await response.text();
        try {
          json = JSON.parse(text);
        } catch {
          json = { message: text };
        }
      }

      if (!response.ok) {
        if (response.status === 401) {
          if (__DEV__) {
            console.warn(`[DayFlow API 401] ${options.method || "GET"} ${url}`);
          }
          await this.clearSession();
          this.onSessionExpiredCallback?.();
        }
        const errorMessage =
          json?.error || json?.message || `HTTP ${response.status}: ${response.statusText}`;
        throw new ApiError(errorMessage, response.status, json);
      }

      return json as T;
    } catch (err: any) {
      clearTimeout(timeout);
      if (err.name === "AbortError") {
        throw new ApiError("Request timed out. Please check your network connection.", 408);
      }
      if (err instanceof ApiError) {
        throw err;
      }
      throw new ApiError(
        err.message || "Network request failed. Is the DayFlow backend running?",
        0
      );
    }
  }

  static async get<T>(path: string, params?: Record<string, any>): Promise<T> {
    let fullPath = path;
    if (params) {
      const sp = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) {
          sp.set(k, String(v));
        }
      }
      const qs = sp.toString();
      if (qs) {
        fullPath += (path.includes("?") ? "&" : "?") + qs;
      }
    }
    return this.request<T>(fullPath, { method: "GET" });
  }

  static async post<T>(path: string, body?: any): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  static async patch<T>(path: string, body?: any): Promise<T> {
    return this.request<T>(path, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  static async put<T>(path: string, body?: any): Promise<T> {
    return this.request<T>(path, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  static async delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }
}
