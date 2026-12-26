import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AddressDto,
  ApiResponse,
  AuthResponse,
  BookingDto,
  CartDto,
  CategoryDto,
  NotificationDto,
  OrderDto,
  PaginatedResult,
  ProductDto,
  UserSummary,
} from '@aziyah/shared';
import { Platform } from 'react-native';
import { useMobileStore } from '@/store/useMobileStore';

const DEFAULT_API =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000/api/v1' : 'http://localhost:4000/api/v1';

export const MOBILE_API_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API;

async function mobileFetch<T>(
  path: string,
  options: RequestInit = {},
  cacheKey?: string,
): Promise<T> {
  const state = useMobileStore.getState();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (state.accessToken) {
    headers.set('Authorization', `Bearer ${state.accessToken}`);
  }
  if (state.cartSessionId) {
    headers.set('x-cart-session', state.cartSessionId);
  }

  try {
    const res = await fetch(`${MOBILE_API_URL}${path}`, { ...options, headers });
    const json = (await res.json().catch(() => ({}))) as ApiResponse<T> & { message?: string };
    if (!res.ok) {
      throw new Error(json.message || `API Error (${res.status})`);
    }
    if (cacheKey) {
      await AsyncStorage.setItem(`cache:${cacheKey}`, JSON.stringify(json.data)).catch(() => {});
    }
    return json.data;
  } catch (err) {
    if (cacheKey) {
      const cached = await AsyncStorage.getItem(`cache:${cacheKey}`).catch(() => null);
      if (cached) {
        return JSON.parse(cached) as T;
      }
    }
    throw err;
  }
}

export const mobileApi = {
  getHome: () =>
    mobileFetch<{
      categories: CategoryDto[];
      newArrivals: ProductDto[];
      trending: ProductDto[];
      bestSellers: ProductDto[];
    }>('/storefront/home', {}, 'home'),

  getCategories: () => mobileFetch<CategoryDto[]>('/categories', {}, 'categories'),

  getProducts: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const qStr = qs.toString();
    return mobileFetch<PaginatedResult<ProductDto>>(
      `/products${qStr ? `?${qStr}` : ''}`,
      {},
      `products:${qStr}`,
    );
  },

  getProduct: (idOrSlug: string) =>
    mobileFetch<ProductDto>(`/products/${idOrSlug}`, {}, `product:${idOrSlug}`),

  login: (email: string, password: string) =>
    mobileFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
  }) =>
    mobileFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => mobileFetch<UserSummary & { addresses: AddressDto[] }>('/users/me'),
  updateProfile: (payload: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string }) =>
    mobileFetch<UserSummary>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadAvatar: async (uri: string, mimeType = 'image/jpeg') => {
    const formData = new FormData();
    formData.append('file', {
      uri,
      name: `avatar-${Date.now()}.jpg`,
      type: mimeType,
    } as unknown as Blob);
    return mobileFetch<{ url: string }>('/uploads?folder=avatars', {
      method: 'POST',
      body: formData,
    });
  },
  createAddress: (payload: Omit<AddressDto, 'id'>) =>
    mobileFetch<AddressDto>('/users/me/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAddress: (id: string) =>
    mobileFetch(`/users/me/addresses/${id}`, { method: 'DELETE' }),

  getCart: () => mobileFetch<CartDto>('/cart'),
  addCartItem: (variantId: string, quantity = 1) =>
    mobileFetch<CartDto>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ variantId, quantity }),
    }),
  updateCartItem: (itemId: string, quantity: number) =>
    mobileFetch<CartDto>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (itemId: string) =>
    mobileFetch<CartDto>(`/cart/items/${itemId}`, { method: 'DELETE' }),

  getWishlist: () =>
    mobileFetch<Array<{ id: string; productId: string; product: ProductDto }>>('/wishlist'),
  addWishlist: (productId: string) =>
    mobileFetch('/wishlist', { method: 'POST', body: JSON.stringify({ productId }) }),
  removeWishlist: (productId: string) =>
    mobileFetch(`/wishlist/${productId}`, { method: 'DELETE' }),

  createOrder: (payload: Record<string, unknown>) =>
    mobileFetch<OrderDto>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrders: () => mobileFetch<OrderDto[]>('/orders'),
  getOrder: (id: string) => mobileFetch<OrderDto>(`/orders/${id}`),
  createPaymentOrder: (orderId: string) =>
    mobileFetch<{
      providerOrderId: string;
      amountInPaise: number;
      mockPaymentHint?: { suggestedPaymentId: string; suggestedSignature: string };
    }>('/payments/create-order', { method: 'POST', body: JSON.stringify({ orderId }) }),
  verifyPayment: (payload: Record<string, unknown>) =>
    mobileFetch('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),

  getNotifications: () => mobileFetch<NotificationDto[]>('/notifications'),
  markNotificationRead: (id: string) =>
    mobileFetch(`/notifications/${id}/read`, { method: 'PATCH' }),

  createBooking: (payload: Record<string, unknown>) =>
    mobileFetch<BookingDto>('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
};
