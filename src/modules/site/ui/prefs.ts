'use client';
/** Preferences live in cookies so the server renders the right language/theme (no flash). */
export function setPref(name: 'fy_lang' | 'fy_theme', value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}
