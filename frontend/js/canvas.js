import { getCategoryMeta } from './categories.js';
import { t, translateGarmentName } from './i18n.js';

/**
 * 试衣间穿搭排布画布
 * - 默认无模特纯穿搭排布（按头→上衣/外套→下装→鞋→侧边包包自动落位）
 * - 支持一键切换「真人底图」模式
 * - 支持：
 *   1. 单指/鼠标拖拽移动位置
 *   2. 选中后拖动四个角控制点直接拉伸改变尺寸（电脑 & 手机单指均适用）
 *   3. 手机端双指捏合（Pinch-to-Zoom）直接放大缩小选中单品
 *   4. 右上角快捷删除/放回衣橱按钮 + 滑块精细调节
 */
export class FittingStage {
  constructor(stageEl, { onChange, onSelect } = {}) {
    this.stageEl = stageEl;
    this.onChange = onChange || (() => {});
    this.onSelect = onSelect || (() => {});

    this.mode = 'flatlay';
    this.showGuides = true;
    this.modelImageUrl = '';
    this.sceneImageUrl = '';
    this.sceneBlur = 0;
    this.sceneSoften = 0;
    this.layers = [];
    this.selectedUid = null;

    this._drag = null;
    this._resize = null;
    this._activePointers = new Map();
    this._pinch = null;

    this._bindStageEvents();
  }

  setMode(mode) {
    this.mode = mode === 'model' ? 'model' : 'flatlay';
    this.render();
  }

  setShowGuides(show) {
    this.showGuides = Boolean(show);
    this.render();
  }

  setModel(imageUrl) {
    this.modelImageUrl = imageUrl;
    this.render();
  }

  setScene({ imageUrl = '', blur = 2, soften = 0.18 } = {}) {
    this.sceneImageUrl = imageUrl || '';
    this.sceneBlur = Number(blur) || 0;
    this.sceneSoften = Number(soften) || 0;
    this.render();
  }

  getLayers() {
    return this.layers;
  }

  getSelectedLayer() {
    return this.layers.find((l) => l.uid === this.selectedUid) || null;
  }

  hasItem(itemId) {
    return this.layers.some((l) => l.itemId === itemId);
  }

  toggleItem(item) {
    const existingIdx = this.layers.findIndex((l) => l.itemId === item.id);
    if (existingIdx >= 0) {
      const removed = this.layers[existingIdx];
      this.layers.splice(existingIdx, 1);
      if (this.selectedUid === removed.uid) {
        this.selectedUid = this.layers.length ? this.layers[this.layers.length - 1].uid : null;
      }
      this._rebalanceUpperPair();
      this.render();
      this._emit();
      return false;
    }

    const meta = getCategoryMeta(item.category);

    if (item.category === 'dress') {
      this.layers = this.layers.filter(
        (l) => !['dress', 'top', 'bottom'].includes(l.category)
      );
    } else if (item.category === 'top' || item.category === 'bottom') {
      this.layers = this.layers.filter(
        (l) => l.category !== 'dress' && l.category !== item.category
      );
    } else if (meta.exclusive) {
      this.layers = this.layers.filter((l) => l.category !== item.category);
    }

    const layer = {
      uid: `layer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      itemId: item.id,
      name: item.name,
      name_en: item.name_en || '',
      category: item.category,
      color_name: item.color_name || '',
      color_hex: item.color_hex || '#D8CFC4',
      image_url: item.image_url,
      x: meta.x ?? 0.5,
      y: meta.y ?? 0.45,
      w: meta.w ?? 0.4,
      scale: 1,
      rotation: 0,
      flipX: false,
      zIndex: meta.z ?? 30,
      userMoved: false,
    };

    this.layers.push(layer);
    this.selectedUid = layer.uid;
    this._rebalanceUpperPair();
    this.render();
    this._emit();
    return true;
  }

  _rebalanceUpperPair() {
    const top = this.layers.find((l) => l.category === 'top');
    const outer = this.layers.find((l) => l.category === 'outerwear');
    if (top && outer) {
      if (!top.userMoved) {
        top.x = 0.36;
        top.y = 0.34;
        top.w = 0.37;
      }
      if (!outer.userMoved) {
        outer.x = 0.61;
        outer.y = 0.37;
        outer.w = 0.43;
      }
    } else if (top && !top.userMoved) {
      const m = getCategoryMeta('top');
      top.x = m.x;
      top.y = m.y;
      top.w = m.w;
    } else if (outer && !outer.userMoved) {
      outer.x = 0.48;
      outer.y = 0.37;
      outer.w = 0.46;
    }
  }

  autoArrangeAll() {
    for (const layer of this.layers) {
      const meta = getCategoryMeta(layer.category);
      layer.x = meta.x ?? 0.5;
      layer.y = meta.y ?? 0.45;
      layer.w = meta.w ?? 0.4;
      layer.scale = 1;
      layer.rotation = 0;
      layer.flipX = false;
      layer.zIndex = meta.z ?? 30;
      layer.userMoved = false;
    }
    this._rebalanceUpperPair();
    this.render();
    this._emit();
  }

  loadLayers(layers) {
    this.layers = (layers || []).map((l, idx) => ({
      ...l,
      uid: l.uid || `layer_${Date.now()}_${idx}`,
      scale: l.scale ?? 1,
      rotation: l.rotation ?? 0,
      flipX: Boolean(l.flipX),
      zIndex: l.zIndex ?? 30,
    }));
    this.selectedUid = this.layers.length ? this.layers[this.layers.length - 1].uid : null;
    this.render();
    this._emit();
  }

  clearAll() {
    this.layers = [];
    this.selectedUid = null;
    this.render();
    this._emit();
  }

  selectLayer(uid) {
    this.selectedUid = uid;
    this.render();
    this.onSelect(this.getSelectedLayer());
  }

  updateSelected(patch) {
    const layer = this.getSelectedLayer();
    if (!layer) return;
    Object.assign(layer, patch);
    this.render();
    this._emit();
  }

  moveSelectedLayerZ(delta) {
    const layer = this.getSelectedLayer();
    if (!layer) return;
    layer.zIndex = Math.max(5, Math.min(99, (layer.zIndex || 30) + delta));
    this.render();
    this._emit();
  }

  removeSelected() {
    if (!this.selectedUid) return;
    this.layers = this.layers.filter((l) => l.uid !== this.selectedUid);
    this.selectedUid = this.layers.length ? this.layers[this.layers.length - 1].uid : null;
    this._rebalanceUpperPair();
    this.render();
    this._emit();
  }

  resetSelectedPosition() {
    const layer = this.getSelectedLayer();
    if (!layer) return;
    const meta = getCategoryMeta(layer.category);
    layer.x = meta.x ?? 0.5;
    layer.y = meta.y ?? 0.45;
    layer.w = meta.w ?? 0.4;
    layer.scale = 1;
    layer.rotation = 0;
    layer.flipX = false;
    layer.zIndex = meta.z ?? 30;
    layer.userMoved = false;
    this._rebalanceUpperPair();
    this.render();
    this._emit();
  }

  _emit() {
    this.onChange(this.layers);
    this.onSelect(this.getSelectedLayer());
  }

  _applyLayerTransform(node, layer) {
    node.style.left = `${layer.x * 100}%`;
    node.style.top = `${layer.y * 100}%`;
    node.style.width = `${layer.w * 100}%`;
    node.style.transform = `translate(-50%, -50%) scale(${layer.scale}) rotate(${layer.rotation}deg)`;
    const img = node.querySelector('img');
    if (img) {
      img.style.transform = layer.flipX ? 'scaleX(-1)' : '';
    }
    // 反向补偿四个角手柄与标签的尺寸，确保缩小或放大衣服时手柄始终清晰好点
    const inv = 1 / Math.max(0.45, Math.min(2.2, layer.scale));
    node.querySelectorAll('.resize-handle, .stage-layer-badge').forEach((el) => {
      if (el.classList.contains('stage-layer-badge')) {
        el.style.transform = `translateX(-50%) scale(${inv})`;
      } else {
        el.style.transform = `scale(${inv})`;
      }
    });
  }

  render() {
    if (!this.stageEl) return;

    // Optional custom photo-spot / mood scene background
    let sceneWrap = this.stageEl.querySelector('.stage-scene-bg');
    if (this.sceneImageUrl) {
      if (!sceneWrap) {
        sceneWrap = document.createElement('div');
        sceneWrap.className = 'stage-scene-bg';
        sceneWrap.innerHTML = '<img class="stage-scene-img" alt="" draggable="false" /><div class="stage-scene-veil"></div>';
        this.stageEl.prepend(sceneWrap);
      }
      const sImg = sceneWrap.querySelector('.stage-scene-img');
      const sVeil = sceneWrap.querySelector('.stage-scene-veil');
      if (sImg.src !== this.sceneImageUrl) sImg.src = this.sceneImageUrl;
      sImg.style.filter = this.sceneBlur > 0 ? `blur(${this.sceneBlur}px)` : 'none';
      sVeil.style.background = `rgba(253, 250, 245, ${Math.max(0, Math.min(0.7, this.sceneSoften))})`;
      sceneWrap.style.display = 'block';
    } else if (sceneWrap) {
      sceneWrap.style.display = 'none';
    }

    let modelImg = this.stageEl.querySelector('.stage-model-img');
    if (this.mode === 'model' && this.modelImageUrl) {
      if (!modelImg) {
        modelImg = document.createElement('img');
        modelImg.className = 'stage-model-img';
        modelImg.alt = '试衣模特底图';
        modelImg.draggable = false;
        this.stageEl.appendChild(modelImg);
      }
      if (modelImg.src !== this.modelImageUrl) modelImg.src = this.modelImageUrl;
      modelImg.style.display = 'block';
    } else if (modelImg) {
      modelImg.style.display = 'none';
    }

    let guides = this.stageEl.querySelector('.stage-zone-guides');
    if (!guides) {
      guides = document.createElement('div');
      guides.className = 'stage-zone-guides';
      this.stageEl.appendChild(guides);
    }
    guides.innerHTML = `
      <div class="zone-slot zone-hat"><span>${t('zoneHat')}</span></div>
      <div class="zone-slot zone-top"><span>${t('zoneTop')}</span></div>
      <div class="zone-slot zone-bag"><span>${t('zoneBag')}</span></div>
      <div class="zone-slot zone-bottom"><span>${t('zoneBottom')}</span></div>
      <div class="zone-slot zone-shoes"><span>${t('zoneShoes')}</span></div>
    `;
    guides.style.display =
      this.mode === 'flatlay' && this.showGuides && this.layers.length < 3 ? 'block' : 'none';

    this.stageEl.querySelectorAll('.stage-layer').forEach((n) => n.remove());

    const sorted = [...this.layers].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const layer of sorted) {
      const displayName = translateGarmentName(layer.name, layer.name_en);
      const wrap = document.createElement('div');
      wrap.className = `stage-layer${layer.uid === this.selectedUid ? ' is-selected' : ''}`;
      wrap.dataset.uid = layer.uid;
      wrap.style.zIndex = String(layer.zIndex || 30);

      const img = document.createElement('img');
      img.src = layer.image_url;
      img.alt = displayName;
      img.draggable = false;
      wrap.appendChild(img);

      if (layer.uid === this.selectedUid) {
        const badge = document.createElement('span');
        badge.className = 'stage-layer-badge';
        badge.textContent = `${displayName} · ${Math.round(layer.scale * 100)}%`;
        wrap.appendChild(badge);

        // 四个角缩放手柄（电脑拖四角 / 手机单指拖四角均可自由改变尺寸）
        for (const corner of ['nw', 'ne', 'sw', 'se']) {
          const handle = document.createElement('div');
          handle.className = `resize-handle handle-${corner}`;
          handle.dataset.corner = corner;
          handle.title = t('resizeTitle');
          wrap.appendChild(handle);
        }
      }

      this._applyLayerTransform(wrap, layer);
      this.stageEl.appendChild(wrap);
    }
  }

  _bindStageEvents() {
    if (!this.stageEl) return;

    this.stageEl.addEventListener('pointerdown', (e) => {
      this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 手机双指捏合缩放（Pinch-to-Zoom）：只要屏幕上同时按下两根手指，直接缩放当前选中的衣物（或最顶层衣物）
      if (this._activePointers.size === 2) {
        this._drag = null;
        this._resize = null;
        let target = this.getSelectedLayer();
        if (!target && this.layers.length) {
          target = this.layers[this.layers.length - 1];
          this.selectedUid = target.uid;
          this.render();
        }
        if (target) {
          const pts = Array.from(this._activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this._pinch = {
            uid: target.uid,
            startDist: Math.max(10, dist),
            origScale: target.scale,
          };
        }
        return;
      }

      // 1. 是否点中了四个角缩放控制点？
      const handleEl = e.target.closest('.resize-handle');
      if (handleEl) {
        e.preventDefault();
        e.stopPropagation();
        const layerEl = handleEl.closest('.stage-layer');
        const uid = layerEl?.dataset.uid;
        const layer = this.layers.find((l) => l.uid === uid);
        if (!layer) return;

        const rect = this.stageEl.getBoundingClientRect();
        const centerX = rect.left + layer.x * rect.width;
        const centerY = rect.top + layer.y * rect.height;
        const startDist = Math.max(12, Math.hypot(e.clientX - centerX, e.clientY - centerY));

        this._resize = {
          uid,
          centerX,
          centerY,
          startDist,
          origScale: layer.scale,
        };
        this.stageEl.setPointerCapture?.(e.pointerId);
        return;
      }

      // 2. 是否点中了衣物本身（拖拽移动）？
      const layerEl = e.target.closest('.stage-layer');
      if (!layerEl) {
        this.selectedUid = null;
        this.render();
        this.onSelect(null);
        return;
      }

      e.preventDefault();
      const uid = layerEl.dataset.uid;
      this.selectedUid = uid;
      const layer = this.getSelectedLayer();
      if (!layer) return;

      const rect = this.stageEl.getBoundingClientRect();
      this._drag = {
        uid,
        startX: e.clientX,
        startY: e.clientY,
        origX: layer.x,
        origY: layer.y,
        rectW: rect.width,
        rectH: rect.height,
      };
      this.stageEl.setPointerCapture?.(e.pointerId);
      this.render();
      this.onSelect(layer);
    });

    this.stageEl.addEventListener('pointermove', (e) => {
      if (this._activePointers.has(e.pointerId)) {
        this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // 手机双指捏合缩放
      if (this._pinch && this._activePointers.size >= 2) {
        const layer = this.layers.find((l) => l.uid === this._pinch.uid);
        if (!layer) return;
        const pts = Array.from(this._activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const factor = dist / this._pinch.startDist;
        layer.scale = Math.max(0.35, Math.min(2.4, Number((this._pinch.origScale * factor).toFixed(3))));
        const node = this.stageEl.querySelector(`.stage-layer[data-uid="${layer.uid}"]`);
        if (node) {
          this._applyLayerTransform(node, layer);
          const badge = node.querySelector('.stage-layer-badge');
          if (badge) badge.textContent = `${translateGarmentName(layer.name, layer.name_en)} · ${Math.round(layer.scale * 100)}%`;
        }
        return;
      }

      // 拖动四个角控制点自由拉伸大小
      if (this._resize) {
        const layer = this.layers.find((l) => l.uid === this._resize.uid);
        if (!layer) return;
        const curDist = Math.max(8, Math.hypot(e.clientX - this._resize.centerX, e.clientY - this._resize.centerY));
        const factor = curDist / this._resize.startDist;
        layer.scale = Math.max(0.35, Math.min(2.4, Number((this._resize.origScale * factor).toFixed(3))));
        const node = this.stageEl.querySelector(`.stage-layer[data-uid="${layer.uid}"]`);
        if (node) {
          this._applyLayerTransform(node, layer);
          const badge = node.querySelector('.stage-layer-badge');
          if (badge) badge.textContent = `${translateGarmentName(layer.name, layer.name_en)} · ${Math.round(layer.scale * 100)}%`;
        }
        return;
      }

      // 拖拽移动位置
      if (this._drag) {
        const layer = this.layers.find((l) => l.uid === this._drag.uid);
        if (!layer) return;
        const dx = (e.clientX - this._drag.startX) / this._drag.rectW;
        const dy = (e.clientY - this._drag.startY) / this._drag.rectH;
        layer.x = Math.max(0.05, Math.min(0.95, this._drag.origX + dx));
        layer.y = Math.max(0.03, Math.min(0.97, this._drag.origY + dy));
        layer.userMoved = true;

        const node = this.stageEl.querySelector(`.stage-layer[data-uid="${layer.uid}"]`);
        if (node) {
          node.style.left = `${layer.x * 100}%`;
          node.style.top = `${layer.y * 100}%`;
        }
      }
    });

    const endInteraction = (e) => {
      this._activePointers.delete(e.pointerId);
      if (this._activePointers.size < 2 && this._pinch) {
        this._pinch = null;
        this._emit();
      }
      if (this._resize) {
        this._resize = null;
        this._emit();
      }
      if (this._drag) {
        this._drag = null;
        this.onChange(this.layers);
      }
    };
    this.stageEl.addEventListener('pointerup', endInteraction);
    this.stageEl.addEventListener('pointercancel', endInteraction);
  }

  async renderCompositePng(width = 720, height = 1080) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#FDFCFA');
    grad.addColorStop(1, '#F5F0E8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const loadImg = (src) =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    if (this.sceneImageUrl) {
      const sceneImg = await loadImg(this.sceneImageUrl);
      if (sceneImg) {
        const sw = sceneImg.naturalWidth || sceneImg.width || width;
        const sh = sceneImg.naturalHeight || sceneImg.height || height;
        const cover = Math.max(width / sw, height / sh);
        const dw = sw * cover;
        const dh = sh * cover;
        ctx.save();
        if (this.sceneBlur > 0) {
          ctx.filter = `blur(${Math.round(this.sceneBlur * 1.5)}px)`;
        }
        ctx.drawImage(sceneImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
        ctx.restore();
        if (this.sceneSoften > 0) {
          ctx.fillStyle = `rgba(253, 250, 245, ${Math.max(0, Math.min(0.7, this.sceneSoften))})`;
          ctx.fillRect(0, 0, width, height);
        }
      }
    }

    if (this.mode === 'model' && this.modelImageUrl) {
      const modelImg = await loadImg(this.modelImageUrl);
      if (modelImg) {
        const mw = modelImg.naturalWidth || modelImg.width || 360;
        const mh = modelImg.naturalHeight || modelImg.height || 660;
        const ratio = Math.min((width * 0.92) / mw, (height * 0.94) / mh);
        const dw = mw * ratio;
        const dh = mh * ratio;
        ctx.drawImage(modelImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
      }
    }

    const sorted = [...this.layers].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    for (const layer of sorted) {
      const img = await loadImg(layer.image_url);
      if (!img) continue;
      const iw = img.naturalWidth || img.width || 240;
      const ih = img.naturalHeight || img.height || 240;
      const drawW = width * layer.w;
      const drawH = drawW * (ih / iw);

      ctx.save();
      ctx.translate(width * layer.x, height * layer.y);
      ctx.scale(layer.scale * (layer.flipX ? -1 : 1), layer.scale);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.shadowColor = 'rgba(42, 32, 22, 0.16)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    return canvas.toDataURL('image/png');
  }
}
