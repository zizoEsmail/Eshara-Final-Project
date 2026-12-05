import { apiClient } from './client';

/**
 * Private files (lab results, verification documents) need the Bearer token,
 * so they can't be plain links: fetch as a blob, then hand it to the browser.
 */
export async function downloadPrivateFile(url, fallbackName = 'file') {
  const res = await apiClient.get(url, { responseType: 'blob' });
  const header = res.headers?.['content-disposition'] ?? '';
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  const name = star ? decodeURIComponent(star[1]) : plain ? plain[1] : fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}
