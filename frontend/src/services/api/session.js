const KEY = 'hakeem.session';
export const sessionStore = {
  get() {
    try {
      const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  set(s, remember = true) {
    try {
      (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  },
  /** Replace the stored session in whichever storage already holds it. */
  update(s) {
    try {
      const remember = localStorage.getItem(KEY) !== null;
      (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
