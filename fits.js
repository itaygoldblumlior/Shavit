// Fit check: one outfit photo per day, kept only on this device.
// iPhone app: a JPEG per day in the app's own storage (Filesystem, Directory.Data), because
// Preferences is for small text. Website: IndexedDB. The day → photo index lives in state.fits.
import { Filesystem, Directory } from '@capacitor/filesystem';
import { isNative, sandbox } from './helper-store.js';

const DIR = 'shavit/fits';
const path = (date) => `${DIR}/${date}.jpg`;
let db;

function openDb() {
  if (db) return db;
  db = new Promise((resolve, reject) => {
    const req = indexedDB.open(sandbox ? 'shavit-fits-disposable-qa' : 'shavit-fits', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fits');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return db;
}
async function idb(mode, action) {
  const store = (await openDb()).transaction('fits', mode).objectStore('fits');
  return new Promise((resolve, reject) => {
    const req = action(store);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

/** Save a day's photo (a JPEG data URL). */
export async function putFit(date, dataUrl) {
  if (isNative)
    await Filesystem.writeFile({
      path: path(date),
      data: dataUrl.split(',')[1],
      directory: Directory.Data,
      recursive: true,
    });
  else await idb('readwrite', (s) => s.put(dataUrl, date));
}

/** A day's photo as a data URL, or null if there is none. */
export async function getFit(date) {
  try {
    if (isNative) {
      const { data } = await Filesystem.readFile({ path: path(date), directory: Directory.Data });
      return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : null;
    }
    return await idb('readonly', (s) => s.get(date));
  } catch {
    return null;
  }
}

export async function removeFit(date) {
  try {
    if (isNative) await Filesystem.deleteFile({ path: path(date), directory: Directory.Data });
    else await idb('readwrite', (s) => s.delete(date));
  } catch {
    // already gone
  }
}

/** Make a phone photo small enough to keep: at most 1440 px tall/wide, JPEG. */
export async function shrinkPhoto(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo.');
  if (file.size > 40e6) throw new Error('Choose a photo under 40 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Couldn’t open this photo.'));
      i.src = url;
    });
    const scale = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Sunday-first week (Shavit's week) containing the date. Returns 7 YYYY-MM-DD keys. */
export function weekOf(date) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  });
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });

/**
 * The shareable 9:16 collage: "my week in fits", 4 + 3 tiles, Shavit's colours and end line.
 * days: [{ date, label, photo (data URL or null) }]; colours from the current look.
 */
export async function weekCollage(days, title, colours) {
  const W = 1080,
    H = 1920,
    canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  c.fillStyle = colours.bg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = colours.text;
  c.font = '400 92px Gelasio, Georgia, serif';
  c.fillText('my week', 70, 220);
  c.fillStyle = colours.accent;
  c.font = 'italic 400 92px Gelasio, Georgia, serif';
  c.fillText('in fits', 70, 320);
  c.fillStyle = colours.muted;
  c.font = '600 36px Inter, -apple-system, Helvetica, sans-serif';
  c.fillText(title, 72, 390);
  const cols = 4,
    gap = 22,
    x0 = 60,
    tileW = (W - x0 * 2 - gap * (cols - 1)) / cols,
    tileH = Math.round(tileW * 2), // outfit photos are tall
    rowY = [500, 500 + tileH + 100];
  const round = (x, y, w, h, r) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  };
  for (const [i, d] of days.entries()) {
    const col = i % cols,
      row = Math.floor(i / cols),
      x = x0 + col * (tileW + gap),
      y = rowY[row];
    c.fillStyle = colours.muted;
    c.font = '600 30px Inter, -apple-system, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.fillText(d.label, x + tileW / 2, y - 22);
    c.save();
    round(x, y, tileW, tileH, 26);
    c.clip();
    if (d.photo) {
      const img = await loadImage(d.photo);
      const s = Math.max(tileW / img.width, tileH / img.height);
      c.drawImage(
        img,
        x + (tileW - img.width * s) / 2,
        y + (tileH - img.height * s) / 2,
        img.width * s,
        img.height * s,
      );
    } else {
      c.fillStyle = colours.panel;
      c.fillRect(x, y, tileW, tileH);
      c.fillStyle = colours.muted;
      c.font = '400 54px Gelasio, Georgia, serif';
      c.fillText(String(Number(d.date.slice(8))), x + tileW / 2, y + tileH / 2 + 18);
    }
    c.restore();
    c.textAlign = 'left';
  }
  c.fillStyle = colours.text;
  c.font = '400 64px Gelasio, Georgia, serif';
  c.textAlign = 'center';
  c.fillText('shavit.', W / 2, H - 150);
  c.fillStyle = colours.muted;
  c.font = '500 30px Inter, -apple-system, Helvetica, sans-serif';
  c.fillText('your cool friend · shavitcoolfriend.com', W / 2, H - 98);
  return canvas.toDataURL('image/png');
}
