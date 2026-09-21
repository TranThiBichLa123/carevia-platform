/**
 * Configuration utility for API endpoints
 * Handles both development and production environments
 */

interface ApiConfig {
  baseUrl: string;
  isProduction: boolean;
}

/**
 * Get API configuration
 */
export const getApiConfig = (): ApiConfig => {
  const isClient = typeof window !== "undefined";

  const isProduction =
    process.env.NODE_ENV === "production" ||
    process.env.NEXT_PUBLIC_APP_ENV === "production";

  /*
   * Client:
   *   NEXT_PUBLIC_API_URL
   *
   * Server Component:
   *   API_ENDPOINT
   *
   * Nếu API_ENDPOINT không tồn tại thì fallback về
   * NEXT_PUBLIC_API_URL trước khi dùng URL mặc định.
   */
  const rawBaseUrl = isClient
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.API_ENDPOINT ||
      process.env.NEXT_PUBLIC_API_URL;

  const fallbackUrl = isProduction
    ? "https://carevia-platform.onrender.com"
    : "http://localhost:8081";

  const baseUrl = (rawBaseUrl || fallbackUrl).replace(/\/$/, "");

  return {
    baseUrl,
    isProduction,
  };
};

/**
 * Check whether API endpoint was explicitly configured
 */
export const hasExplicitApiEndpoint = (): boolean => {
  const isClient = typeof window !== "undefined";

  if (isClient) {
    return Boolean(process.env.NEXT_PUBLIC_API_URL);
  }

  return Boolean(
    process.env.API_ENDPOINT ||
    process.env.NEXT_PUBLIC_API_URL
  );
};

/**
 * Main fetch function
 */
export async function fetchWithConfig<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const { baseUrl } = getApiConfig();

  const cleanEndpoint = endpoint.startsWith("/")
    ? endpoint
    : `/${endpoint}`;

  const url = `${baseUrl}${cleanEndpoint}`;

  console.log("🌐 API REQUEST:", url);

  const headers = new Headers(options?.headers);

  /*
   * Chỉ tự thêm Content-Type khi chưa được truyền vào.
   */
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const mergedOptions: RequestInit = {
    ...options,
    headers,

    // Trong lúc debug nên tắt cache
    cache: options?.cache ?? "no-store",
  };

  try {
    const response = await fetch(url, mergedOptions);

    console.log(
      `📡 API RESPONSE: ${response.status} ${url}`
    );

    if (!response.ok) {
      throw new Error(
        `API Error ${response.status} ${response.statusText}: ${url}`
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    console.error("❌ API FETCH FAILED");
    console.error("URL:", url);
    console.error("ERROR:", error);

    /*
     * Quan trọng:
     * Không return [] ở đây.
     *
     * Vì API trả object mà return [] sẽ che mất bug.
     */
    throw error;
  }
}

/**
 * Get authentication headers
 */
export const getAuthHeaders = (
  token?: string
): Record<string, string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (
    token &&
    token !== "undefined" &&
    token !== "null"
  ) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

/**
 * Build query string from parameters
 */
export const buildQueryString = (
  params: Record<string, string | number | boolean>
): string => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      searchParams.append(key, String(value));
    }
  });

  const queryString = searchParams.toString();

  return queryString ? `?${queryString}` : "";
};

/**
 * Common API endpoints
 */
export const API_ENDPOINTS = {
  // Auth
  LOGIN: "/api/v1/auth/signin",
  REGISTER: "/api/v1/auth/signup",
  REFRESH: "/api/v1/auth/refresh",

  // Devices
  PRODUCTS: "/api/v1/devices",
  PRODUCT_BY_ID: (id: string) =>
    `/api/v1/devices/${id}`,

  // Categories
  CATEGORIES: "/api/v1/categories",
  CATEGORY_BY_ID: (id: string) =>
    `/api/v1/categories/${id}`,

  // Brands
  BRANDS: "/api/v1/devices/brands",
  BRAND_BY_ID: (id: string) =>
    `/api/v1/devices/brands/${id}`,

  // Users
  USERS: "/api/v1/users",
  USER_BY_ID: (id: string) =>
    `/api/v1/users/${id}`,
  USER_PROFILE: "/api/v1/users/profile",

  // Orders
  ORDERS: "/api/v1/orders",
  ORDER_BY_ID: (id: string) =>
    `/api/v1/orders/${id}`,
  USER_ORDERS: (userId: string) =>
    `/api/v1/orders/user/${userId}`,

  // Cart
  CART: "/api/v1/cart",
  ADD_TO_CART: "/api/v1/cart/add",
  REMOVE_FROM_CART: "/api/v1/cart/remove",

  // Stats
  STATS: "/api/v1/stats",
  ANALYTICS: "/api/v1/analytics",
} as const;