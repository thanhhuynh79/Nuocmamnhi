/** localStorage can throw (Safari private mode, blocked cookies, quota). Never let it break the page. */
const PREFIX = 'nhi:';

export function getPref(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function setPref(key: string, value: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    /* ignore */
  }
}
