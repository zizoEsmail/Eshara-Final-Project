import { apiClient, USE_MOCKS } from '@/services/api/client';
import { delay } from '@/services/mock/delay';

const KEY = 'hakeem.contactMessages';

const mock = {
  /** Stores the message locally (the API version emails the support team). */
  async send(input) {
    const msg = { ...input, id: Date.now(), createdAt: new Date().toISOString() };
    try {
      const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
      list.push(msg);
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable — still acknowledge */
    }
    return delay({ id: msg.id }, 500);
  },
};

const http = {
  async send(input) {
    return (await apiClient.post('/contact', input)).data;
  },
};

export const contactService = USE_MOCKS ? mock : http;
