/** Arabic-aware normalisation for search/matching (diacritics, alef/teh-marbuta/yeh variants). */
export const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();

export const normEmail = (s: unknown) => String(s ?? '').trim().toLowerCase();

export const usd = (n: unknown) => '$' + (Number(n) || 0).toFixed(2);

export const arDigits = (s: unknown) =>
  String(s ?? '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٫/g, '.');

export const initials = (s: unknown) => String(s ?? '').trim().slice(0, 2);

export const shortId = (id: string) => id.slice(-6);

export function waNumber(raw: unknown) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '961' + d.slice(1);
  else if (d && d.length <= 8) d = '961' + d;
  return d;
}

export const mapsUrl = (l: { lat: number; lng: number }) => `https://www.google.com/maps?q=${l.lat},${l.lng}`;
