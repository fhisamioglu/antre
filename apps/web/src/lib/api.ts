const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface ValidationErrorDetail {
  field: string;
  message: string;
}

export interface ApiError {
  error: string;
  code?: string;
  details?: ValidationErrorDetail[];
}

export class ApiErrorException extends Error {
  code: string;
  details?: ValidationErrorDetail[];
  
  constructor(message: string, code: string = 'UNKNOWN_ERROR', details?: ValidationErrorDetail[]) {
    super(message);
    this.name = 'ApiErrorException';
    this.code = code;
    this.details = details;
  }
}

export async function fetchApi(
  endpoint: string,
  options: RequestInit = {}
): Promise<any> {
  const url = `${API_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  
  // Add auth token if available
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(url, {
    ...options,
    headers,
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    // Handle validation errors with details
    if (data.code === 'VALIDATION_ERROR' && data.details) {
      throw new ApiErrorException(data.error, data.code, data.details);
    }
    throw new ApiErrorException(data.error || 'An error occurred', data.code || 'UNKNOWN_ERROR');
  }
  
  return data;
}

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName: string; role: string }) =>
    fetchApi('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  
  login: (data: { email: string; password: string }) =>
    fetchApi('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  
  me: () => fetchApi('/api/auth/me'),
};

// Listings API
export const listingsApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/listings${query}`);
  },
  
  getBySlug: (slug: string) => fetchApi(`/api/listings/${slug}`),
  
  create: (data: any) => fetchApi('/api/listings', { method: 'POST', body: JSON.stringify(data) }),
  
  update: (id: string, data: any) => fetchApi(`/api/listings/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  
  submit: (id: string) => fetchApi(`/api/listings/${id}/submit`, { method: 'POST' }),
  
  delete: (id: string) => fetchApi(`/api/listings/${id}`, { method: 'DELETE' }),
};

// User API
export const userApi = {
  getProfile: () => fetchApi('/api/users/profile'),
  updateProfile: (data: any) => fetchApi('/api/users/profile', { method: 'PATCH', body: JSON.stringify(data) }),
  getListings: () => fetchApi('/api/users/listings'),
  getOffers: () => fetchApi('/api/users/offers'),
  getFavorites: () => fetchApi('/api/users/favorites'),
  addFavorite: (listingId: string) => fetchApi(`/api/users/favorites/${listingId}`, { method: 'POST' }),
  removeFavorite: (listingId: string) => fetchApi(`/api/users/favorites/${listingId}`, { method: 'DELETE' }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    fetchApi('/api/users/password', { method: 'PATCH', body: JSON.stringify(data) }),
};

// Offers API
export const offersApi = {
  getReceived: () => fetchApi('/api/offers/received'),
  getSent: () => fetchApi('/api/users/offers'),
  getById: (id: string) => fetchApi(`/api/offers/${id}`),
  create: (data: { listingId: string; amount: number; currency?: string; terms?: string }) =>
    fetchApi('/api/offers', { method: 'POST', body: JSON.stringify(data) }),
  respond: (id: string, status: 'ACCEPTED' | 'REJECTED') =>
    fetchApi(`/api/offers/${id}/respond`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  withdraw: (id: string) =>
    fetchApi(`/api/offers/${id}`, { method: 'DELETE' }),
};

// Notifications API
export const notificationsApi = {
  getAll: (params?: { page?: string; limit?: string }) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/notifications${query}`);
  },
  getUnreadCount: () => fetchApi('/api/notifications/unread-count'),
  markAsRead: (id: string) => fetchApi(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllAsRead: () => fetchApi('/api/notifications/read-all', { method: 'PATCH' }),
  delete: (id: string) => fetchApi(`/api/notifications/${id}`, { method: 'DELETE' }),
};

// KYC API
export const kycApi = {
  getStatus: () => fetchApi('/api/kyc/status'),
  submit: (data: any) => fetchApi('/api/kyc/submit', { method: 'POST', body: JSON.stringify(data) }),
};

// Valuation API
export const valuationApi = {
  calculate: (data: any) => fetchApi('/api/valuations', { method: 'POST', body: JSON.stringify(data) }),
  getMultipliers: () => fetchApi('/api/valuations/multipliers'),
  getPublicValuation: (id: string) => fetchApi(`/api/valuations/public/${id}`),
  getMyHistory: () => fetchApi('/api/valuations/my-history'),
  getListingValuations: (listingId: string) => fetchApi(`/api/valuations/listing/${listingId}`),
};

// Admin Valuation API
export const adminValuationApi = {
  getAll: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/valuations${query}`);
  },
  getStats: () => fetchApi('/api/valuations/stats'),
  getMultipliers: () => fetchApi('/api/valuations/multipliers'),
  updateMultiplier: (id: string, data: any) =>
    fetchApi(`/api/valuations/multipliers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  createMultiplier: (data: any) =>
    fetchApi('/api/valuations/multipliers', { method: 'POST', body: JSON.stringify(data) }),
  deleteMultiplier: (id: string) =>
    fetchApi(`/api/valuations/multipliers/${id}`, { method: 'DELETE' }),
};

// Payments API
export const paymentsApi = {
  createListingPayment: (listingId: string) =>
    fetchApi('/api/payments/create-listing-payment', { method: 'POST', body: JSON.stringify({ listingId }) }),
  createSuccessFee: (offerId: string, amount: number) =>
    fetchApi('/api/payments/create-success-fee', { method: 'POST', body: JSON.stringify({ offerId, amount }) }),
  createCheckoutSession: (listingId: string, successUrl: string, cancelUrl: string) =>
    fetchApi('/api/payments/create-checkout-session', { method: 'POST', body: JSON.stringify({ listingId, successUrl, cancelUrl }) }),
  getMyPayments: () => fetchApi('/api/payments/my-payments'),
  getPayment: (id: string) => fetchApi(`/api/payments/${id}`),
};

// Admin API
export const adminApi = {
  getStats: () => fetchApi('/api/admin/stats'),
  getUsers: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/admin/users${query}`);
  },
  updateUserStatus: (id: string, status: string) =>
    fetchApi(`/api/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getPendingListings: () => fetchApi('/api/admin/listings/pending'),
  getAllListings: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/admin/listings${query}`);
  },
  reviewListing: (id: string, action: 'approve' | 'reject', reason?: string) =>
    fetchApi(`/api/admin/listings/${id}/review`, { method: 'POST', body: JSON.stringify({ action, reason }) }),
  featureListing: (id: string, featured: boolean) =>
    fetchApi(`/api/admin/listings/${id}/feature`, { method: 'PATCH', body: JSON.stringify({ featured }) }),
  getKycSubmissions: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/kyc/admin/submissions${query}`);
  },
  reviewKyc: (id: string, status: 'APPROVED' | 'REJECTED', notes?: string) =>
    fetchApi(`/api/kyc/admin/${id}/review`, { method: 'POST', body: JSON.stringify({ status, notes }) }),
  getPayments: (params?: Record<string, string>) => {
    const query = params ? `?${new URLSearchParams(params)}` : '';
    return fetchApi(`/api/admin/payments${query}`);
  },
  getPaymentStats: () => fetchApi('/api/admin/payments/stats'),
};