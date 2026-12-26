import {
  AdminDashboardDto,
  ApiResponse,
  AuthResponse,
  BookingDto,
  CategoryDto,
  CouponDto,
  OrderDto,
  ProductDto,
  StockMovementDto,
} from '@aziyah/shared';
import { useAdminStore } from '@/store/useAdminStore';

export const ADMIN_API_URL =
  process.env.NEXT_PUBLIC_ADMIN_API_URL || '/api/v1';

export const ADMIN_API_ORIGIN =
  ADMIN_API_URL.startsWith('/') ? '' : ADMIN_API_URL.replace(/\/api\/v1\/?$/, '');

async function adminFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<T> {
  const state = useAdminStore.getState();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (state.accessToken) {
    headers.set('Authorization', `Bearer ${state.accessToken}`);
  }

  const res = await fetch(`${ADMIN_API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && retry && state.refreshToken) {
    const refreshed = await refreshAdminToken(state.refreshToken);
    if (refreshed) return adminFetch<T>(path, options, false);
    state.clearAuth();
  }

  const json = (await res.json().catch(() => ({}))) as ApiResponse<T> & { message?: string };
  if (!res.ok) {
    throw new Error(json.message || `API Error (${res.status})`);
  }
  return json.data;
}

async function refreshAdminToken(refreshToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${ADMIN_API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as ApiResponse<AuthResponse>;
    useAdminStore
      .getState()
      .setAuth(json.data.user, json.data.tokens.accessToken, json.data.tokens.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export interface AdminCustomerRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: string;
  segment: string;
  isActive: boolean;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface InventoryRow {
  id: string;
  variantId: string;
  sku: string;
  size: string;
  color: string;
  productId: string;
  productName: string;
  isPublished: boolean;
  quantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: string;
}

export const adminApi = {
  login: (email: string, password: string) =>
    adminFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => adminFetch('/auth/logout', { method: 'POST' }),

  getDashboard: () => adminFetch<AdminDashboardDto>('/admin/dashboard'),

  uploadImage: async (file: File, folder = 'products') => {
    const formData = new FormData();
    formData.append('file', file);
    return adminFetch<{ url: string; publicId: string; provider: string }>(
      `/uploads?folder=${encodeURIComponent(folder)}`,
      { method: 'POST', body: formData },
    );
  },

  // Products
  getProducts: () => adminFetch<ProductDto[]>('/admin/products'),
  createProduct: (payload: Record<string, unknown>) =>
    adminFetch<ProductDto>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (id: string, payload: Record<string, unknown>) =>
    adminFetch<ProductDto>(`/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    adminFetch(`/admin/products/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => adminFetch<CategoryDto[]>('/admin/categories'),
  createCategory: (payload: Record<string, unknown>) =>
    adminFetch<CategoryDto>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (id: string, payload: Record<string, unknown>) =>
    adminFetch<CategoryDto>(`/admin/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: string) =>
    adminFetch(`/admin/categories/${id}`, { method: 'DELETE' }),

  // Orders
  getOrders: (status?: string) =>
    adminFetch<Array<OrderDto & { customer?: { email: string; firstName: string; lastName: string } }>>(
      `/admin/orders${status ? `?status=${status}` : ''}`,
    ),
  updateOrderStatus: (id: string, payload: Record<string, unknown>) =>
    adminFetch<OrderDto>(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getOrderInvoice: (id: string) =>
    adminFetch<{
      invoiceNumber: string;
      issuedAt: string;
      seller: Record<string, string>;
      customer: { firstName: string; lastName: string; email: string; phone?: string };
      order: OrderDto;
    }>(`/admin/orders/${id}/invoice`),

  // Inventory
  getInventory: () => adminFetch<InventoryRow[]>('/admin/inventory'),
  adjustInventory: (payload: {
    variantId: string;
    type: string;
    quantityDelta: number;
    reason?: string;
  }) =>
    adminFetch('/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStockMovements: () => adminFetch<StockMovementDto[]>('/admin/inventory/movements'),

  // Customers
  getCustomers: () => adminFetch<AdminCustomerRow[]>('/admin/customers'),
  getCustomer: (id: string) =>
    adminFetch<AdminCustomerRow & { orders: OrderDto[]; bookings: BookingDto[] }>(
      `/admin/customers/${id}`,
    ),
  updateCustomer: (id: string, payload: { isActive?: boolean; segment?: string; role?: string }) =>
    adminFetch(`/admin/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Bookings
  getBookings: () => adminFetch<BookingDto[]>('/admin/bookings'),
  updateBooking: (id: string, payload: { status: string; assignedDate?: string; adminNotes?: string }) =>
    adminFetch<BookingDto>(`/admin/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Marketing
  getCoupons: () => adminFetch<CouponDto[]>('/admin/coupons'),
  createCoupon: (payload: Record<string, unknown>) =>
    adminFetch<CouponDto>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCoupon: (id: string, payload: Record<string, unknown>) =>
    adminFetch<CouponDto>(`/admin/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteCoupon: (id: string) =>
    adminFetch(`/admin/coupons/${id}`, { method: 'DELETE' }),

  getBanners: () =>
    adminFetch<
      Array<{
        id: string;
        title: string;
        subtitle?: string;
        imageUrl: string;
        ctaLabel?: string;
        ctaUrl?: string;
        placement: string;
        isActive: boolean;
      }>
    >('/admin/banners'),
  createBanner: (payload: Record<string, unknown>) =>
    adminFetch('/admin/banners', { method: 'POST', body: JSON.stringify(payload) }),
  deleteBanner: (id: string) => adminFetch(`/admin/banners/${id}`, { method: 'DELETE' }),

  getNewsletter: () =>
    adminFetch<Array<{ id: string; email: string; isActive: boolean; createdAt: string }>>(
      '/admin/newsletter',
    ),

  // Analytics & Settings
  getAnalytics: () =>
    adminFetch<{
      summary: {
        totalRevenue: number;
        totalOrders: number;
        validOrderCount: number;
        cancelledOrderCount: number;
        cancellationRate: number;
        averageOrderValue: number;
        retentionRate: number;
      };
      monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>;
      categoryPerformance: Array<{ category: string; revenue: number; units: number }>;
    }>('/admin/analytics'),

  getSettings: () => adminFetch<Record<string, Record<string, unknown>>>('/admin/settings'),
  updateSetting: (key: string, value: Record<string, unknown>) =>
    adminFetch(`/admin/settings/${key}`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),
  getAuditLogs: () =>
    adminFetch<
      Array<{
        id: string;
        actorEmail?: string;
        action: string;
        entityType: string;
        entityId?: string;
        createdAt: string;
      }>
    >('/admin/audit-logs'),

  // Reviews & Notifications
  getReviews: () =>
    adminFetch<
      Array<{
        id: string;
        rating: number;
        title?: string | null;
        comment: string;
        isVerifiedPurchase: boolean;
        isApproved: boolean;
        createdAt: string;
        user: { firstName: string; lastName: string };
        product: { id: string; name: string; slug: string };
      }>
    >('/admin/reviews'),
  moderateReview: (id: string, isApproved: boolean) =>
    adminFetch(`/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved }),
    }),

  getNotifications: () =>
    adminFetch<
      Array<{
        id: string;
        type: string;
        title: string;
        message: string;
        isRead: boolean;
        createdAt: string;
        user: { email: string; firstName: string; lastName: string };
      }>
    >('/admin/notifications'),
  broadcastNotification: (payload: {
    title: string;
    message: string;
    type?: string;
    linkUrl?: string;
  }) =>
    adminFetch<{ sentCount: number }>('/admin/notifications/broadcast', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
