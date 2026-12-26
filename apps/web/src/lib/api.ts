import {
  AddressDto,
  ApiResponse,
  AuthResponse,
  BookingDto,
  CartDto,
  CategoryDto,
  OrderDto,
  PaginatedResult,
  ProductDto,
  ReviewDto,
  UserSummary,
} from '@aziyah/shared';
import { useAppStore } from '@/store/useAppStore';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export const API_PUBLIC_ORIGIN =
  API_BASE_URL.startsWith('/') ? '' : API_BASE_URL.replace(/\/api\/v1\/?$/, '');
export const catalogImageUrl = (filename: string) => `${API_PUBLIC_ORIGIN}/catalog/${filename}`;

async function rawFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true,
): Promise<T> {
  const state = useAppStore.getState();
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

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOnAuth && state.refreshToken) {
    const refreshed = await attemptTokenRefresh(state.refreshToken);
    if (refreshed) {
      return rawFetch<T>(path, options, false);
    }
    state.clearAuth();
  }

  const json = (await res.json().catch(() => ({}))) as ApiResponse<T> & {
    message?: string;
  };

  if (!res.ok) {
    throw new Error(json.message || `Request failed (${res.status})`);
  }

  return json.data;
}

async function attemptTokenRefresh(refreshToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as ApiResponse<AuthResponse>;
    useAppStore
      .getState()
      .setAuth(json.data.user, json.data.tokens.accessToken, json.data.tokens.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export interface HomeStorefrontData {
  banners: Array<{
    id: string;
    title: string;
    subtitle?: string | null;
    imageUrl: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    placement: string;
  }>;
  categories: CategoryDto[];
  newArrivals: ProductDto[];
  trending: ProductDto[];
  bestSellers: ProductDto[];
  testimonials?: ReviewDto[];
  settings: Record<string, unknown>;
}

export const api = {
  getHome: () => rawFetch<HomeStorefrontData>('/storefront/home'),
  subscribeNewsletter: (email: string) =>
    rawFetch<{ subscribed: boolean; email: string }>('/storefront/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  getCategories: () => rawFetch<CategoryDto[]>('/categories'),

  getProducts: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        qs.set(k, String(v));
      }
    });
    const query = qs.toString();
    return rawFetch<PaginatedResult<ProductDto>>(`/products${query ? `?${query}` : ''}`);
  },

  searchSuggestions: (q: string) =>
    rawFetch<PaginatedResult<ProductDto>>(`/products/search?q=${encodeURIComponent(q)}&limit=5`),

  getProduct: (idOrSlug: string) =>
    rawFetch<ProductDto & { reviews: ReviewDto[] }>(`/products/${idOrSlug}`),

  submitReview: (payload: { productId: string; rating: number; title?: string; comment: string }) =>
    rawFetch('/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Auth & Recovery
  login: (email: string, password: string) =>
    rawFetch<AuthResponse>('/auth/login', {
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
    rawFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email: string) =>
    rawFetch<{ requested: boolean; devResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    rawFetch<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }),
  logout: () => rawFetch('/auth/logout', { method: 'POST' }),

  // User & Addresses
  getMe: () => rawFetch<UserSummary & { addresses: AddressDto[] }>('/users/me'),
  updateMe: (payload: { firstName?: string; lastName?: string; phone?: string }) =>
    rawFetch<UserSummary>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  createAddress: (payload: Omit<AddressDto, 'id'>) =>
    rawFetch<AddressDto>('/users/me/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteAddress: (id: string) =>
    rawFetch(`/users/me/addresses/${id}`, { method: 'DELETE' }),

  // Cart
  getCart: () => rawFetch<CartDto>('/cart'),
  addCartItem: (variantId: string, quantity: number) =>
    rawFetch<CartDto>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ variantId, quantity }),
    }),
  updateCartItem: (itemId: string, quantity: number) =>
    rawFetch<CartDto>(`/cart/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (itemId: string) =>
    rawFetch<CartDto>(`/cart/items/${itemId}`, { method: 'DELETE' }),
  mergeGuestCart: () => rawFetch<CartDto>('/cart/merge', { method: 'POST' }),

  // Wishlist
  getWishlist: () =>
    rawFetch<Array<{ id: string; productId: string; product: ProductDto }>>('/wishlist'),
  addWishlist: (productId: string) =>
    rawFetch<Array<{ id: string; productId: string; product: ProductDto }>>('/wishlist', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),
  removeWishlist: (productId: string) =>
    rawFetch<Array<{ id: string; productId: string; product: ProductDto }>>(
      `/wishlist/${productId}`,
      { method: 'DELETE' },
    ),

  // Orders & Payments
  previewCoupon: (code: string, subtotal: number) =>
    rawFetch<{ code: string; description?: string; discountAmount: number }>(
      '/orders/preview-coupon',
      { method: 'POST', body: JSON.stringify({ code, subtotal }) },
    ),
  createOrder: (payload: {
    paymentMethod: 'ONLINE' | 'COD';
    shippingAddress: Record<string, string>;
    couponCode?: string;
    notes?: string;
  }) =>
    rawFetch<OrderDto>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrders: () => rawFetch<OrderDto[]>('/orders'),
  getOrder: (id: string) => rawFetch<OrderDto>(`/orders/${id}`),
  cancelOrder: (id: string, reason?: string) =>
    rawFetch<OrderDto>(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  trackOrder: (orderNumber: string) =>
    rawFetch<{
      orderNumber: string;
      status: string;
      paymentMethod: string;
      paymentStatus: string;
      totalAmount: number;
      createdAt: string;
      shipment?: {
        status: string;
        carrier?: string | null;
        trackingNumber?: string | null;
        estimatedDelivery?: string | null;
      } | null;
      items: Array<{
        productName: string;
        variantLabel: string;
        quantity: number;
        imageUrl?: string | null;
      }>;
    }>(`/orders/track/${encodeURIComponent(orderNumber)}`),

  createPaymentOrder: (orderId: string) =>
    rawFetch<{
      provider: string;
      mode: 'mock' | 'razorpay';
      providerOrderId: string;
      amountInPaise: number;
      currency: string;
      keyId: string;
      mockPaymentHint?: {
        suggestedPaymentId: string;
        suggestedSignature: string;
      };
    }>('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    }),

  verifyPayment: (payload: {
    orderId: string;
    providerOrderId: string;
    providerPaymentId: string;
    providerSignature: string;
  }) =>
    rawFetch<{ verified: boolean; orderId: string; orderNumber: string }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Bookings
  createBooking: (payload: {
    type: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    preferredDate: string;
    garmentCategory?: string;
    measurementsNotes?: string;
    customizationNotes?: string;
  }) =>
    rawFetch<BookingDto>('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyBookings: () => rawFetch<BookingDto[]>('/bookings/me'),
};
