import { ApiError } from '@/types';
import { apiClient, USE_MOCKS } from '@/services/api/client';
import { db, nextId, persist } from '@/services/mock/store';
import { currentUser, delay } from '@/services/mock/delay';
const toUser = ({ password: _p, doctorId: _d, organizationIds: _o, ...u }) => u;
const mock = {
  async login({ email, password }) {
    const u = db().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.password !== password) {
      await delay(null, 300);
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid credentials');
    }
    if (u.isActive === false) throw new ApiError(403, 'ACCOUNT_DISABLED', 'Account disabled');
    return delay({ accessToken: `mock.${u.id}`, user: toUser(u) }, 300);
  },
  async register(input) {
    if (db().users.some((x) => x.email.toLowerCase() === input.email.toLowerCase()))
      throw new ApiError(409, 'EMAIL_TAKEN', 'Email taken');
    // Public registration can only ever create Patients (never Admin).
    const u = {
      id: `u-${nextId()}`,
      email: input.email.trim(),
      phone: input.phone,
      password: input.password,
      fullName: { ar: input.fullNameAr, en: input.fullNameEn },
      roles: ['Patient'],
      preferredLanguage: input.lang,
    };
    db().users.push(u);
    db().notifications.push({
      id: nextId(),
      userId: u.id,
      category: 'Account',
      isRead: false,
      createdAt: new Date().toISOString(),
      title: { en: 'Welcome to Hakeem', ar: 'مرحباً بك في حكيم' },
      body: { en: 'Your patient account is ready.', ar: 'حساب المريض الخاص بك جاهز.' },
    });
    persist();
    return delay({ accessToken: `mock.${u.id}`, user: toUser(u) }, 350);
  },
  async registerProvider(input) {
    if (db().users.some((x) => x.email.toLowerCase() === input.email.toLowerCase()))
      throw new ApiError(409, 'EMAIL_TAKEN', 'Email taken');
    const u = {
      id: `u-${nextId()}`,
      email: input.email.trim(),
      phone: input.phone,
      password: input.password,
      fullName: { ar: input.fullNameAr, en: input.fullNameEn },
      roles: [input.role],
      preferredLanguage: input.lang,
      verificationStatus: 'Pending',
    };
    db().users.push(u);
    db().notifications.push({
      id: nextId(),
      userId: u.id,
      category: 'Verification',
      isRead: false,
      createdAt: new Date().toISOString(),
      title: { en: 'Verification request received', ar: 'تم استلام طلب التوثيق' },
      body: {
        en: `We received ${input.documents.length} document(s). An administrator will review them.`,
        ar: `استلمنا ${input.documents.length} مستند. سيقوم المسؤول بمراجعتها.`,
      },
    });
    persist();
    return delay({ accessToken: `mock.${u.id}`, user: toUser(u) }, 450);
  },
  async me() {
    return delay(toUser(currentUser()), 60);
  },
  async logout() {
    return delay(undefined, 50);
  },
  async updateMe(patch) {
    const u = currentUser();
    if (patch.fullNameAr || patch.fullNameEn) u.fullName = { ar: patch.fullNameAr ?? u.fullName.ar, en: patch.fullNameEn ?? u.fullName.en };
    if (patch.phone) u.phone = patch.phone;
    persist();
    return delay(toUser(u), 200);
  },
  async changePassword({ currentPassword, newPassword }) {
    const u = currentUser();
    if (u.password !== currentPassword) throw new ApiError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
    u.password = newPassword;
    persist();
    return delay(undefined, 200);
  },
  /** Always answers the same way so the endpoint cannot be used to discover accounts. */
  async forgotPassword(email) {
    const u = db().users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (u) {
      const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
      db().resetTokens = [...(db().resetTokens ?? []).filter((r) => r.userId !== u.id), { token, userId: u.id, expiresAt: Date.now() + 3600000 }];
      persist();
      // Development only: the API emails this link; the mock logs it so the flow can be tested.
      console.info(`[Hakeem dev] password reset link: ${location.origin}/reset-password?token=${token}`);
    }
    return delay(true, 400);
  },
  async resetPassword(token, password) {
    const r = (db().resetTokens ?? []).find((x) => x.token === token && x.expiresAt > Date.now());
    if (!r) throw new ApiError(400, 'INVALID_TOKEN', 'Invalid or expired link');
    const u = db().users.find((x) => x.id === r.userId);
    u.password = password;
    db().resetTokens = db().resetTokens.filter((x) => x.token !== token);
    persist();
    return delay(true, 300);
  },
};
const http = {
  async login(i) {
    return (await apiClient.post('/auth/login', i)).data;
  },
  async register(i) {
    return (await apiClient.post('/auth/register', i)).data;
  },
  async registerProvider(i) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(i)) if (k !== 'documents') fd.append(k, String(v));
    i.documents.forEach((f) => fd.append('documents', f));
    return (await apiClient.post('/auth/register-provider', fd)).data;
  },
  async me() {
    return (await apiClient.get('/me')).data;
  },
  async logout() {
    await apiClient.post('/auth/logout');
  },
  async updateMe(patch) {
    return (await apiClient.put('/me', patch)).data;
  },
  async changePassword(body) {
    await apiClient.put('/me/password', body);
  },
  async forgotPassword(email) { await apiClient.post('/auth/forgot-password', { email }); },
  async resetPassword(token, password) { await apiClient.post('/auth/reset-password', { token, password }); },
};
export const authService = USE_MOCKS ? mock : http;
