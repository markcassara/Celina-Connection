import type { AdminEvent, Business, ClaimRequest, LegacyHillsPetitionSignature, ReportedBug, Review, UserProfile } from '../types';

export interface BusinessDiscoveryDraft {
  name: string;
  category: string;
  description: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  logoUrl: string;
  coverImageUrl: string;
  confidenceNotes: string[];
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const payload = await response.json();
      if (payload?.error) message = payload.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

async function request<T>(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    headers: {
      'content-type': 'application/json',
      ...(init?.headers || {}),
    },
    credentials: 'include',
    ...init,
  });
  return readJson<T>(response);
}

export const api = {
  logout() {
    return request<{ authenticated: false }>('/api/logout', { method: 'POST' });
  },
  bootstrap() {
    return request<{ businesses: Business[]; reportedBugs: ReportedBug[] }>('/api/bootstrap');
  },
  paymentConfig() {
    return request<{ stripeEnabled: boolean; eventPromotionEnabled: boolean; blackFriday: { tier: string; interval: string; percentOff: number; firstYearCents: number; endsAt: string } | null }>('/api/payment-config');
  },
  createBusiness(payload: Partial<Business> & { name: string; category: string; description: string; phone: string; email: string; tier: Business['tier'] }) {
    return request<Business>('/api/businesses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateBusiness(id: string, payload: Partial<Business>) {
    return request<Business>(`/api/businesses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  updateOwnBusiness(id: string, payload: Partial<Business>) {
    return request<Business>(`/api/owner/businesses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  ownerRegister(payload: Partial<Business> & { name: string; category: string; description: string; phone: string; email: string; password: string; startedAt: number; company?: string }) {
    return request<{ business: Business; currentUser?: UserProfile; requiresEmailVerification?: boolean; message?: string; verificationUrl?: string }>('/api/owner/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  discoverBusiness(payload: { businessName: string; website: string }) {
    return request<{ draft: BusinessDiscoveryDraft }>('/api/owner/discover-business', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  ownerResendVerification(email: string) {
    return request<{ message: string; verificationUrl?: string }>('/api/owner/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  ownerVerifyEmail(token: string) {
    return request<{ business: Business; currentUser: UserProfile; verified: boolean }>(`/api/owner/verify-email?token=${encodeURIComponent(token)}`);
  },
  ownerLogin(email: string, password: string) {
    return request<{ business: Business; currentUser: UserProfile }>('/api/owner/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  ownerForgotPassword(email: string) {
    return request<{ message: string }>('/api/owner/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  ownerResetPassword(token: string, password: string) {
    return request<{ business: Business; currentUser: UserProfile; reset: boolean }>('/api/owner/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    });
  },
  ownerSession() {
    return request<{ authenticated: boolean; business: Business; currentUser: UserProfile }>('/api/owner/session');
  },
  deleteBusiness(id: string) {
    return request<void>(`/api/businesses/${id}`, {
      method: 'DELETE',
    });
  },
  claimBusiness(id: string, email: string) {
    return request<{ business: Business; currentUser: UserProfile }>(`/api/businesses/${id}/claim`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
  createClaimRequest(payload: Pick<ClaimRequest, 'businessId' | 'requesterName' | 'requesterEmail' | 'requesterPhone' | 'role'> & Partial<Pick<ClaimRequest, 'proofUrl' | 'notes'>>) {
    return request<ClaimRequest>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  adminLogin(password: string) {
    return request<{ authenticated: boolean }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },
  adminSession() {
    return request<{ authenticated: boolean }>('/api/admin/session');
  },
  sendMissingVisualsNotifications(payload: { deadlineHours?: number; includeUnclaimed?: boolean } = {}) {
    return request<{
      deadline: string;
      deadlineHours: number;
      includeUnclaimed: boolean;
      attempted: number;
      sent: Array<{ id: string; name: string; email: string }>;
      skipped: Array<{ id: string; name: string; email: string; reason: string }>;
      failed: Array<{ id: string; name: string; email: string; error: string }>;
    }>('/api/admin/notifications/missing-visuals', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  addReview(id: string, payload: Omit<Review, 'id' | 'createdAt'>) {
    return request<{ business: Business; review: Review }>(`/api/businesses/${id}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  likeBusiness(id: string, liked = true) {
    return request<{ business: Business; votesCount: number; liked: boolean }>(`/api/businesses/${id}/likes`, {
      method: 'POST',
      body: JSON.stringify({ liked }),
    });
  },
  trackGrowthAction(id: string, action: 'share-click' | 'referral-visit') {
    return request<{ business: Business; growthCredits: Business['growthCredits'] }>(`/api/businesses/${id}/growth/${action}`, {
      method: 'POST',
    });
  },
  updateOwnerNotificationSettings(id: string, payload: { notificationsEnabled: boolean; eventNotificationsEnabled: boolean }) {
    return request<Business>(`/api/owner/businesses/${id}/notification-settings`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  adminBugs() {
    return request<{ reportedBugs: ReportedBug[] }>('/api/admin/bugs');
  },
  adminListEvents() {
    return request<{ events: AdminEvent[]}>('/api/admin/events');
  },
  adminListBusinesses() {
    return request<{ businesses: Business[] }>('/api/admin/businesses');
  },
  adminCreateEvent(payload: Omit<AdminEvent, 'id' | 'createdAt'>) {
    return request<AdminEvent>('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  createBug(payload: Omit<ReportedBug, 'id' | 'createdAt' | 'status'>) {
    return request<ReportedBug>('/api/bugs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateBug(id: string, payload: Partial<ReportedBug>) {
    return request<ReportedBug>(`/api/bugs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  deleteBug(id: string) {
    return request<void>(`/api/bugs/${id}`, {
      method: 'DELETE',
    });
  },
  listPublicLegacyHillsPetitionSignatures() {
    return request<{
      total: number;
      signatures: Array<{
        id: string;
        displayName: string;
        neighborhood: string;
        builder?: string;
        signedAt: string;
      }>;
    }>('/api/petitions/legacy-hills/signatures');
  },
  listLegacyHillsPetitionSignatures() {
    return request<{ signatures: LegacyHillsPetitionSignature[] }>('/api/admin/petitions/legacy-hills/signatures');
  },
  resetDatabase() {
    return request<{ businesses: Business[]; reportedBugs: ReportedBug[] }>('/api/admin/reset', {
      method: 'POST',
    });
  },
  signLegacyHillsPetition(payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    streetAddress: string;
    neighborhood?: string;
    builder?: string;
    comments?: string;
    signatureDataUrl: string;
    eligibilityConfirmed: boolean;
    consent: boolean;
    company?: string;
  }) {
    return request<{ ok: true; contactId?: string; signature?: LegacyHillsPetitionSignature }>('/api/petitions/legacy-hills/signatures', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  adminUpdateLegacyHillsPetitionSignature(id: string, payload: Partial<LegacyHillsPetitionSignature>) {
    return request<{ signature: LegacyHillsPetitionSignature }>(`/api/admin/petitions/legacy-hills/signatures/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  submitNetworkingEventRsvp(payload: { name: string; business: string; email: string; guests: number; notes?: string; company?: string }) {
    return request<{ ok: true }>('/api/networking-event/rsvps', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  submitRegistration(payload: { name: string; business: string; email: string; phone?: string; category: string; website?: string; description?: string; eventUpdates: boolean; listInDirectory: boolean; tier?: 'basic' | 'pro' | 'premium'; interval?: 'month' | 'year'; company?: string }) {
    return request<{ ok: true; checkoutUrl?: string; checkoutUnavailable?: boolean }>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  contactBusiness(id: string, payload: { name: string; email: string; phone?: string; message: string; company?: string }) {
    return request<{ ok: true }>(`/api/businesses/${id}/contact`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  couponCardClaims() {
    return request<{
      categories: { category: string; claimed: boolean }[];
      featuredClaimed: boolean;
      heroClaimed: boolean;
      paidCount: number;
      soldOut: boolean;
      prices: { standard: number; featured: number; hero: number; bundle: number };
      priceBracket: 'first10' | 'next10';
    }>('/api/coupon-card/claims');
  },
  createCouponCardCheckout(payload: { business: string; contactName: string; email: string; phone: string; offer: string; tier: 'standard' | 'featured' | 'hero'; category: string; bundle: boolean; company?: string }) {
    return request<{ url: string }>('/api/coupon-card/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
