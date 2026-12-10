import { matchFashionColor } from './categories.js';

/**
 * 浏览器端智能自动抠图引擎（专为电商商品图/白底/浅灰底/纯色底衣物优化）
 * 支持：
 * 1. 四角与边缘自适应采样 + BFS 洪泛填充去背景
 * 2. 容差调节 + 边缘抗锯齿羽化
 * 3. 可选“去除内部镂空背景”（例如袖子与身体之间、裤腿之间、包带中间）
 * 4. 魔棒点击局部去背景 + 橡皮擦涂抹 + 撤销
 * 5. 自动紧致裁切透明白边 + 自动提取衣物主色调
 */
export class SmartMattingEngine {
  constructor() {
    this.sourceCanvas = document.createElement('canvas');
    this.workCanvas = document.createElement('canvas');
    this.history = [];
    this.width = 0;
    this.height = 0;
    this.loaded = false;
  }

  async loadFromDataUrl(dataUrl, maxDim = 900) {
    const img = await this._loadImage(dataUrl);
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (Math.max(w, h) > maxDim) {
      const ratio = maxDim / Math.max(w, h);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
    }
    this.width = w;
    this.height = h;
    this.sourceCanvas.width = w;
    this.sourceCanvas.height = h;
    this.workCanvas.width = w;
    this.workCanvas.height = h;

    const sctx = this.sourceCanvas.getContext('2d', { willReadFrequently: true });
    sctx.clearRect(0, 0, w, h);
    sctx.drawImage(img, 0, 0, w, h);

    const wctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    wctx.clearRect(0, 0, w, h);
    wctx.drawImage(this.sourceCanvas, 0, 0);

    this.history = [];
    this.loaded = true;
    return { width: w, height: h };
  }

  _loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(new Error('图片加载失败'));
      img.src = src;
    });
  }

  _pushHistory() {
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    const snap = ctx.getImageData(0, 0, this.width, this.height);
    this.history.push(snap);
    if (this.history.length > 15) this.history.shift();
  }

  undo() {
    if (!this.history.length) return false;
    const prev = this.history.pop();
    this.width = prev.width;
    this.height = prev.height;
    this.workCanvas.width = prev.width;
    this.workCanvas.height = prev.height;
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    ctx.putImageData(prev, 0, 0);
    return true;
  }

  resetOriginal() {
    if (!this.loaded) return;
    this._pushHistory();
    this.width = this.sourceCanvas.width;
    this.height = this.sourceCanvas.height;
    this.workCanvas.width = this.width;
    this.workCanvas.height = this.height;
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.drawImage(this.sourceCanvas, 0, 0);
  }

  /**
   * 感知加权 RGB 色彩距离 (0 ~ 255)
   */
  _colorDist(r1, g1, b1, r2, g2, b2) {
    const rmean = (r1 + r2) * 0.5;
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(
      (2 + rmean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rmean) / 256) * db * db
    ) / 3;
  }

  /**
   * 自动智能去背景（从源图重新计算，方便滑块实时调节）
   */
  autoRemoveBackground({ tolerance = 32, feather = 12, removeInterior = false } = {}) {
    if (!this.loaded) return;
    // Always restore full original dimensions so AI-cropped canvases don't clip the source image
    this.width = this.sourceCanvas.width;
    this.height = this.sourceCanvas.height;
    this.workCanvas.width = this.width;
    this.workCanvas.height = this.height;
    const w = this.width;
    const h = this.height;
    const sctx = this.sourceCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = sctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // 1. 采样边缘典型背景色（四角 + 四边中点）
    const samplePoints = [
      [1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2],
      [Math.floor(w * 0.5), 1], [Math.floor(w * 0.5), h - 2],
      [1, Math.floor(h * 0.5)], [w - 2, Math.floor(h * 0.5)],
      [Math.floor(w * 0.25), 1], [Math.floor(w * 0.75), 1],
    ];
    const bgPalette = [];
    for (const [sx, sy] of samplePoints) {
      const idx = (sy * w + sx) * 4;
      if (data[idx + 3] < 20) continue; // 本身已是透明 PNG
      bgPalette.push([data[idx], data[idx + 1], data[idx + 2]]);
    }

    // 如果图片本身已经有大量透明像素（例如已抠好的 PNG），保留原透明状态
    let transparentCorners = 0;
    for (const [sx, sy] of samplePoints.slice(0, 4)) {
      if (data[(sy * w + sx) * 4 + 3] < 20) transparentCorners++;
    }
    if (transparentCorners >= 3) {
      const wctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
      wctx.putImageData(imgData, 0, 0);
      return;
    }

    const minDistToPalette = (r, g, b) => {
      let minD = 999;
      for (let k = 0; k < bgPalette.length; k++) {
        const p = bgPalette[k];
        const d = this._colorDist(r, g, b, p[0], p[1], p[2]);
        if (d < minD) minD = d;
      }
      return minD;
    };

    const total = w * h;
    const visited = new Uint8Array(total);
    const bgMask = new Uint8Array(total); // 1 = background
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    // 从图像四条外边框发起 BFS
    const enqueueIfBg = (x, y) => {
      const pos = y * w + x;
      if (visited[pos]) return;
      const idx = pos * 4;
      if (data[idx + 3] < 20) {
        visited[pos] = 1;
        bgMask[pos] = 1;
        queue[tail++] = pos;
        return;
      }
      const d = minDistToPalette(data[idx], data[idx + 1], data[idx + 2]);
      if (d <= tolerance) {
        visited[pos] = 1;
        bgMask[pos] = 1;
        queue[tail++] = pos;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueueIfBg(x, 0);
      enqueueIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueueIfBg(0, y);
      enqueueIfBg(w - 1, y);
    }

    while (head < tail) {
      const pos = queue[head++];
      const x = pos % w;
      const y = (pos - x) / w;
      const idx = pos * 4;
      const cr = data[idx];
      const cg = data[idx + 1];
      const cb = data[idx + 2];

      // 4-邻域扩展（同时允许轻微渐变背景）
      const neighbors = [];
      if (x > 0) neighbors.push(pos - 1);
      if (x < w - 1) neighbors.push(pos + 1);
      if (y > 0) neighbors.push(pos - w);
      if (y < h - 1) neighbors.push(pos + w);

      for (let n = 0; n < neighbors.length; n++) {
        const npos = neighbors[n];
        if (visited[npos]) continue;
        const nidx = npos * 4;
        if (data[nidx + 3] < 20) {
          visited[npos] = 1;
          bgMask[npos] = 1;
          queue[tail++] = npos;
          continue;
        }
        const nr = data[nidx];
        const ng = data[nidx + 1];
        const nb = data[nidx + 2];
        const dPalette = minDistToPalette(nr, ng, nb);
        const dLocal = this._colorDist(cr, cg, cb, nr, ng, nb);
        if (dPalette <= tolerance || (dLocal <= Math.max(8, tolerance * 0.36) && dPalette <= tolerance * 1.45)) {
          visited[npos] = 1;
          bgMask[npos] = 1;
          queue[tail++] = npos;
        }
      }
    }

    // 可选：去除内部与背景高度一致的封闭空洞（如提手内侧、裤腿缝隙）
    if (removeInterior) {
      const strictTol = Math.max(10, tolerance * 0.72);
      for (let i = 0; i < total; i++) {
        if (bgMask[i]) continue;
        const idx = i * 4;
        if (minDistToPalette(data[idx], data[idx + 1], data[idx + 2]) <= strictTol) {
          bgMask[i] = 1;
        }
      }
    }

    // 2. 应用透明蒙版 + 边缘柔和抗锯齿羽化
    for (let i = 0; i < total; i++) {
      if (bgMask[i]) {
        data[i * 4 + 3] = 0;
      }
    }

    if (feather > 0) {
      const softRange = tolerance + feather * 1.8;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          if (bgMask[pos]) continue;
          // 只处理紧挨背景的边缘像素，保护衣物内部
          const touchesBg =
            bgMask[pos - 1] ||
            bgMask[pos + 1] ||
            bgMask[pos - w] ||
            bgMask[pos + w];
          if (!touchesBg) continue;

          const idx = pos * 4;
          const d = minDistToPalette(data[idx], data[idx + 1], data[idx + 2]);
          if (d < softRange) {
            const alphaFactor = Math.max(0, Math.min(1, (d - tolerance * 0.75) / Math.max(1, softRange - tolerance * 0.75)));
            data[idx + 3] = Math.round(data[idx + 3] * alphaFactor);
          }
        }
      }
    }

    const wctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    wctx.putImageData(imgData, 0, 0);
  }

  /**
   * 魔棒点击局部去背景：点击任意残留背景区域即可精确消除该连通区域
   */
  magicWandAt(normX, normY, tolerance = 30) {
    if (!this.loaded) return;
    const x0 = Math.max(0, Math.min(this.width - 1, Math.floor(normX * this.width)));
    const y0 = Math.max(0, Math.min(this.height - 1, Math.floor(normY * this.height)));

    this._pushHistory();
    const w = this.width;
    const h = this.height;
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const startPos = y0 * w + x0;
    const sIdx = startPos * 4;
    if (data[sIdx + 3] < 10) return;

    const tr = data[sIdx];
    const tg = data[sIdx + 1];
    const tb = data[sIdx + 2];

    const total = w * h;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;
    visited[startPos] = 1;
    queue[tail++] = startPos;

    while (head < tail) {
      const pos = queue[head++];
      const x = pos % w;
      const y = (pos - x) / w;
      data[pos * 4 + 3] = 0;

      const neighbors = [];
      if (x > 0) neighbors.push(pos - 1);
      if (x < w - 1) neighbors.push(pos + 1);
      if (y > 0) neighbors.push(pos - w);
      if (y < h - 1) neighbors.push(pos + w);

      for (let n = 0; n < neighbors.length; n++) {
        const npos = neighbors[n];
        if (visited[npos]) continue;
        const nidx = npos * 4;
        if (data[nidx + 3] < 10) continue;
        const d = this._colorDist(tr, tg, tb, data[nidx], data[nidx + 1], data[nidx + 2]);
        if (d <= tolerance) {
          visited[npos] = 1;
          queue[tail++] = npos;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  /**
   * 橡皮擦笔刷（局部手动擦除杂点）
   */
  eraseAt(normX, normY, radiusPx = 18, saveSnapshot = false) {
    if (!this.loaded) return;
    if (saveSnapshot) this._pushHistory();
    const x = normX * this.width;
    const y = normY * this.height;
    const ctx = this.workCanvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, radiusPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * 替换工作区结果（例如服务端 AI 抠图返回的结果）
   */
  async replaceWorkingImage(dataUrl) {
    if (this.loaded) this._pushHistory();
    const img = await this._loadImage(dataUrl);
    this.width = img.naturalWidth || img.width;
    this.height = img.naturalHeight || img.height;
    this.workCanvas.width = this.width;
    this.workCanvas.height = this.height;
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.drawImage(img, 0, 0);
    this.loaded = true;
  }

  /**
   * 将当前画布与源图重置为外部 URL（支持编辑已有单品时保留原图备选）
   */
  async loadForReEdit(currentUrl, originalUrl = '', maxDim = 900) {
    if (originalUrl) {
      await this.loadFromDataUrl(originalUrl, maxDim);
      await this.replaceWorkingImage(currentUrl);
      this.history = [];
      return { width: this.width, height: this.height };
    }
    return this.loadFromDataUrl(currentUrl, maxDim);
  }

  /**
   * 自动紧致裁切透明白边并导出高清透明 PNG DataURL
   */
  exportCroppedPng(padding = 8) {
    if (!this.loaded) return '';
    const w = this.width;
    const h = this.height;
    const ctx = this.workCanvas.getContext('2d', { willReadFrequently: true });
    const data = ctx.getImageData(0, 0, w, h).data;

    let minX = w, minY = h, maxX = 0, maxY = 0;
    let found = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }

    if (!found) return this.workCanvas.toDataURL('image/png');

    minX = Math.max(0, minX - padding);
    minY = Math.max(0, minY - padding);
    maxX = Math.min(w - 1, maxX + padding);
    maxY = Math.min(h - 1, maxY + padding);

    const cw = Math.max(1, maxX - minX + 1);
    const ch = Math.max(1, maxY - minY + 1);
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    out.getContext('2d').drawImage(this.workCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return out.toDataURL('image/png');
  }

  /**
   * 提取抠图后衣物的主色调，自动匹配最接近的时尚色卡
   */
  extractDominantColor() {
    if (!this.loaded) return matchFashionColor(240, 236, 230);
    const w = this.width;
    const h = this.height;
    const data = this.workCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;

    // 统计量化颜色桶（降采样加速）
    const buckets = new Map();
    const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 4000)));
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const idx = (y * w + x) * 4;
        if (data[idx + 3] < 160) continue;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const key = `${r >> 4},${g >> 4},${b >> 4}`;
        const cur = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
        cur.count++;
        cur.r += r;
        cur.g += g;
        cur.b += b;
        buckets.set(key, cur);
      }
    }

    let best = null;
    for (const v of buckets.values()) {
      if (!best || v.count > best.count) best = v;
    }
    if (!best) return matchFashionColor(240, 236, 230);
    return matchFashionColor(
      Math.round(best.r / best.count),
      Math.round(best.g / best.count),
      Math.round(best.b / best.count)
    );
  }
}
