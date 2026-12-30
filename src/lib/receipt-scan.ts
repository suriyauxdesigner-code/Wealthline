// Browser-side OCR via Tesseract.js. The picture is decoded and read in the
// page (a Web Worker and WASM) and is never uploaded. The engine's own files
// come from Tesseract.js's public CDN the first time this runs.
//
// The engine reads small print well but often skips the amount: it is printed
// large, next to a tick or a logo, so it gets taken for part of a picture, and
// the ₹ sign isn't in its alphabet. So the ₹ signs are found by their shape
// and the digits beside each one are read on their own.
export interface ReceiptScan {
  text: string;
  /** The amount printed largest on the page, if one was found */
  amount?: number;
  /** Every number found beside a ₹ sign, and every other number in large print */
  rupees: number[];
  big: number[];
}

type Box = { x0: number; y0: number; x1: number; y1: number; n: number; id: number; ids?: number[] };
type Page = { w: number; h: number; gray: Uint8Array };

const WIDTH = 1080;

async function toPage(file: File): Promise<Page & { canvas: HTMLCanvasElement }> {
  const bmp = await createImageBitmap(file);
  // Screenshots are read at one size, so text is always about as tall as the engine expects
  const k = Math.min(WIDTH / bmp.width, 4200 / bmp.height), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
  c.imageSmoothingQuality = "high";
  c.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const d = c.getImageData(0, 0, w, h), gray = new Uint8Array(w * h);
  let sum = 0;
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) sum += gray[i] = (d.data[p] * 77 + d.data[p + 1] * 150 + d.data[p + 2] * 29) >> 8;
  const flip = sum / gray.length < 110; // dark mode
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    if (flip) gray[i] = 255 - gray[i];
    d.data[p] = d.data[p + 1] = d.data[p + 2] = gray[i];
  }
  c.putImageData(d, 0, 0);
  return { w, h, gray, canvas };
}

/** Separate shapes in the picture, small enough to be letters */
function shapes(on: Uint8Array, w: number, h: number): { boxes: Box[]; label: Int32Array } {
  const label = new Int32Array(w * h), boxes: Box[] = [], stack: number[] = [];
  let id = 0;
  for (let s = 0; s < on.length; s++) {
    if (!on[s] || label[s]) continue;
    const b: Box = { x0: w, y0: h, x1: 0, y1: 0, n: 0, id: ++id };
    stack.push(s); label[s] = id;
    while (stack.length) {
      const i = stack.pop()!, x = i % w, y = (i / w) | 0;
      b.n++;
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, j = Y * w + X;
        if (X >= 0 && Y >= 0 && X < w && Y < h && on[j] && !label[j]) { label[j] = id; stack.push(j); }
      }
    }
    if (b.y1 - b.y0 < 220 && b.x1 - b.x0 < 220 && b.n > 3) boxes.push(b);
  }
  return { boxes, label };
}
const tall = (b: Box) => b.y1 - b.y0 + 1, wide = (b: Box) => b.x1 - b.x0 + 1;

/** Some fonts draw the top bar of ₹ on its own; join it to the part below */
function withBar(b: Box, bars: Box[]): Box {
  for (const o of bars) {
    const gap = b.y0 - o.y1;
    if (o.id !== b.id && gap > 0 && gap < tall(b) * 0.35 && wide(o) > wide(b) * 0.7 && wide(o) < wide(b) * 1.3 && Math.abs(o.x0 - b.x0) < wide(b) * 0.25)
      return { ...b, x0: Math.min(b.x0, o.x0), x1: Math.max(b.x1, o.x1), y0: o.y0, ids: [b.id, o.id] };
  }
  return b;
}

/** ₹ is the only sign with two full-width bars close together at the top and a leg below */
function isRupee(b: Box, label: Int32Array, w: number): boolean {
  const H = tall(b), W = wide(b);
  if (H < 12 || W / H < 0.42 || W / H > 1.05) return false;
  const own = b.ids ?? [b.id], fill: number[] = [], ext: number[] = [];
  let l = W, r = -1;
  for (let y = 0; y < H; y++) {
    let a = -1, z = -1, n = 0;
    for (let x = 0; x < W; x++) if (own.includes(label[(b.y0 + y) * w + b.x0 + x])) { if (a < 0) a = x; z = x; n++; }
    fill.push(n / W); ext.push(a < 0 ? 0 : (z - a + 1) / W);
    if (y >= Math.floor(H * 0.86) && y < Math.max(Math.floor(H * 0.86) + 1, Math.floor(H * 0.97)) && a >= 0) { l = Math.min(l, a); r = Math.max(r, z); }
  }
  const bars: [number, number][] = [];
  for (let y = 0; y < Math.floor(H * 0.6); y++) if (fill[y] > 0.8) { const t = bars.at(-1); if (t && t[1] === y - 1) t[1] = y; else bars.push([y, y]); }
  if (bars.length < 2 || r < 0) return false;
  const [p, q] = bars, mid = (q[0] + q[1]) / 2 / H, most = (f: number[], i: number, j: number) => Math.max(...f.slice(i, j));
  return p[0] < H * 0.12 && mid > 0.16 && mid < 0.45 && Math.min(...fill.slice(p[1] + 1, q[0])) < 0.6
    && (r - l + 1) / W < 0.78 && (l + r) / 2 / W > 0.3 && most(fill, Math.floor(H * 0.66), H) < 0.86
    && most(fill, p[0], p[1] + 1) > 0.88 && most(fill, q[0], q[1] + 1) > 0.88
    && Math.min(ext[(p[0] + p[1]) >> 1], ext[(q[0] + q[1]) >> 1]) > 0.88 && p[1] - p[0] < H * 0.2 && q[1] - q[0] < H * 0.22;
}

/** The digits, commas and points that follow a ₹ on the same line */
function after(r: Box, boxes: Box[]): Box[] {
  const H = tall(r), out: Box[] = [];
  let x = r.x1;
  for (const b of boxes) {
    if (b.id === r.id || b.x0 <= r.x0 + wide(r) / 2 || b.x0 < x - H * 0.15) continue;
    const digit = tall(b) > H * 0.72 && tall(b) < H * 1.9 && wide(b) < tall(b) * 1.05 && Math.abs((b.y0 + b.y1) / 2 - (r.y0 + r.y1) / 2) < H * 0.55;
    const mark = tall(b) < H * 0.55 && wide(b) < H * 0.4 && b.y0 > r.y0 + H * 0.6 && b.y0 < r.y1 + H * 0.2;
    const paise = !digit && tall(b) > H * 0.4 && wide(b) < tall(b) && b.y0 >= r.y0 - H * 0.2 && b.y1 <= r.y1 + H * 0.2;
    if (!digit && !mark && !paise) continue;
    // A space can follow the ₹ but not split the number
    if (b.x0 - x > H * (out.length ? 0.5 : 0.75)) break;
    out.push(b); x = Math.max(x, b.x1);
  }
  return out;
}

/** Only the given shapes, black on white, at the height the engine reads best and with room between them */
function cut(page: Page, run: Box[], label: Int32Array, dark: boolean, high: number): HTMLCanvasElement {
  const y0 = Math.min(...run.map((b) => b.y0)), y1 = Math.max(...run.map((b) => b.y1)), H = y1 - y0 + 3, k = high / H, room = high * 0.16;
  const o = document.createElement("canvas");
  o.width = Math.ceil(run.reduce((n, b) => n + (wide(b) + 2) * k + room, 60)); o.height = high + 40;
  const q = o.getContext("2d")!;
  q.fillStyle = "#fff"; q.fillRect(0, 0, o.width, o.height);
  q.imageSmoothingQuality = "high";
  let at = 30;
  for (const b of run) {
    const W = wide(b) + 2, a = document.createElement("canvas");
    a.width = W; a.height = H;
    const c = a.getContext("2d")!, d = c.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = b.x0 - 1 + x, Y = y0 - 1 + y, p = (y * W + x) * 4;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const i = X + dx, j = Y + dy; if (i >= 0 && j >= 0 && i < page.w && j < page.h && label[j * page.w + i] === b.id) { near = true; break; } }
      const g = near && X >= 0 && Y >= 0 && X < page.w && Y < page.h ? page.gray[Y * page.w + X] : dark ? 255 : 0;
      d.data[p] = d.data[p + 1] = d.data[p + 2] = dark ? g : 255 - g; d.data[p + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    q.drawImage(a, at, 20, W * k, high);
    at += W * k + room;
  }
  return o;
}

export const toAmount = (s: string): number | undefined => {
  // "1.250" is a misread "1,250": paise are never three digits
  const t = s.replace(/[^\d.,]/g, "").replace(/[.,](?=\d{3}(?!\d))/g, "").replace(/,(?=\d{2},?\d{3})/g, "").replace(/,/g, "").replace(/\.+$/, "");
  return /^\d{1,8}(\.\d{1,4})?$/.test(t) && +t > 0 ? +t : undefined;
};

/** Runs of tall shapes that are all one height, as digits are and words mostly aren't */
function tallRuns(boxes: Box[], rupees: Box[]): Box[][] {
  const hs = boxes.map(tall).filter((h) => h > 11).sort((a, b) => a - b), mid = hs[hs.length >> 1] || 24, runs: Box[][] = [], used = new Set(rupees.map((b) => b.id));
  for (const b of boxes) {
    const H = tall(b);
    if (used.has(b.id) || H < mid * 1.4 || H > 200 || wide(b) > H * 0.95) continue;
    const run = [b]; used.add(b.id);
    for (const c of boxes) {
      const last = run[run.length - 1];
      if (used.has(c.id) || c.x0 <= last.x0) continue;
      const same = Math.abs(tall(c) - H) < H * 0.12 && Math.abs(c.y1 - b.y1) < H * 0.12, dot = tall(c) < H * 0.4 && wide(c) < H * 0.35 && c.y0 > b.y0 + H * 0.6 && c.y0 < b.y1 + H * 0.15;
      if ((same || dot) && c.x0 - last.x1 < H * 0.45) { run.push(c); used.add(c.id); }
    }
    if (run.length < 12) runs.push(run);
  }
  return runs.sort((a, b) => tall(b[0]) - tall(a[0])).slice(0, 8);
}

export async function extractReceiptText(file: File, onProgress?: (percent: number) => void, wantsBig?: (text: string) => boolean): Promise<ReceiptScan> {
  const { createWorker, PSM } = await import("tesseract.js");
  const page = await toPage(file);
  let first = true;
  const worker = await createWorker("eng", undefined, {
    logger: (m) => { if (first && m.status === "recognizing text") onProgress?.(Math.round(m.progress * 90)); },
  });
  try {
    const { data: { text } } = await worker.recognize(page.canvas);
    first = false;

    const found: { v: number; h: number; y: number }[] = [], big: number[] = [];
    // Dark print on a light page first, then light print on a coloured header
    for (const dark of [true, false]) {
      const on = new Uint8Array(page.gray.length);
      for (let i = 0; i < on.length; i++) on[i] = +(dark ? page.gray[i] < 140 : page.gray[i] > 205);
      const { boxes, label } = shapes(on, page.w, page.h);
      boxes.sort((a, b) => a.x0 - b.x0);
      const bars = boxes.filter((b) => wide(b) > tall(b) * 3 && wide(b) > 6);
      const signs = boxes.filter((b) => tall(b) >= 9 && wide(b) <= tall(b) * 1.6).map((b) => withBar(b, bars)).filter((b) => isRupee(b, label, page.w));
      const runs = signs.map((r) => ({ r, run: after(r, boxes) })).filter((x) => x.run.length)
        .sort((a, b) => tall(b.r) - tall(a.r) || a.r.y0 - b.r.y0).slice(0, 8);
      if (dark && wantsBig?.(text)) {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, tessedit_char_whitelist: "" });
        for (const run of tallRuns(boxes, [...signs, ...runs.flatMap((x) => x.run)])) {
          const t = (await worker.recognize(cut(page, run, label, dark, 46))).data.text.trim();
          if (/^\d[\d.,]*$/.test(t) && t.replace(/\D/g, "").length === run.filter((b) => tall(b) > tall(run[0]) * 0.6).length) {
            const v = run.some((b) => tall(b) < tall(run[0]) * 0.6) ? toAmount(t) : +t.replace(/\D/g, "");
            if (v) big.push(v);
          }
        }
      }
      if (runs.length) await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, tessedit_char_whitelist: "0123456789.," });
      for (const { r, run } of runs) {
        // A reading counts only if it has as many digits as there are shapes; otherwise it is read again at another size
        const H = Math.max(...run.map(tall)), top = Math.min(...run.map((b) => b.y0)), digits = run.filter((b) => b.y0 < top + H * 0.5), joined = digits.some((b) => wide(b) > tall(b) * 0.85);
        let v: number | undefined;
        for (const high of [46, 34, 60]) {
          const t = (await worker.recognize(cut(page, run, label, dark, high))).data.text, n = t.replace(/\D/g, "").length;
          if (n === digits.length || (joined && n > digits.length)) { v = toAmount(t); if (v) break; }
        }
        if (v) found.push({ v, h: tall(r), y: r.y0 });
      }
    }
    onProgress?.(100);
    // The payment is the largest amount in print, not in value: balances and cashback are smaller
    const top = Math.max(0, ...found.map((f) => f.h)), best = found.filter((f) => f.h > top * 0.88).sort((a, b) => a.y - b.y)[0];
    return { text, amount: best?.v, rupees: [...new Set(found.map((f) => f.v))], big };
  } finally {
    await worker.terminate();
  }
}
