/* Warna dominan sampul untuk gaya "Warna sampul". Kalau gambar tidak boleh dibaca, dipakai warna turunan dari judul. */
const cache = new Map();
const fallback = key => {
  let h = 0;
  for (const c of String(key || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 38% 34%)`;
};
export function coverColor(url, key) {
  return new Promise(res => {
    if (!url) return res(fallback(key));
    if (cache.has(url)) return res(cache.get(url));
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 16;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const w = 0.15 + (mx ? (mx - mn) / mx : 0);
          r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; n += w;
        }
        r /= n; g /= n; b /= n;
        const k = Math.min(1, 190 / Math.max(r, g, b, 1));
        const col = `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
        cache.set(url, col);
        res(col);
      } catch (e) { res(fallback(key)); }
    };
    img.onerror = () => res(fallback(key));
    img.src = url;
  });
}
