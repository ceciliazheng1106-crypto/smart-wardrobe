import { createDemoItems, createDemoOutfits } from './demoData.js';
import { BUILTIN_MANNEQUINS } from './mannequins.js';
import { getLang } from './i18n.js';

const LS_ITEMS = 'atelier_demo_items_v2';
const LS_MODELS = 'atelier_demo_models_v2';
const LS_OUTFITS = 'atelier_demo_outfits_v2';
const LS_SETTINGS = 'atelier_demo_settings_v1';

let _mode = null; // 'backend' | 'demo'

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readLS(key, fallbackFn) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const fresh = fallbackFn();
  writeLS(key, fresh);
  return fresh;
}

function writeLS(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}

function getDemoModelsInit() {
  return BUILTIN_MANNEQUINS.map((m, idx) => ({
    id: m.id,
    name: m.name,
    name_en: m.name_en,
    subtitle: m.subtitle,
    subtitle_en: m.subtitle_en,
    height_cm: m.height_cm,
    image_url: m.image_url,
    is_builtin: true,
    is_active: idx === 0,
    created_at: new Date().toISOString().slice(0, 19),
  }));
}

async function detectBackend() {
  if (_mode) return _mode;
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1' || location.protocol === 'file:') {
    _mode = 'demo';
    return _mode;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1600);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.status === 'ok') {
          _mode = 'backend';
          return _mode;
        }
      }
    }
  } catch (_) {
    clearTimeout(timer);
  }
  _mode = 'demo';
  return _mode;
}

async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      msg = err.detail || err.message || msg;
    } catch (_) {}
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  async initMode() {
    return detectBackend();
  },

  isDemoMode() {
    return _mode === 'demo';
  },

  resetDemo() {
    try {
      localStorage.removeItem(LS_ITEMS);
      localStorage.removeItem(LS_MODELS);
      localStorage.removeItem(LS_OUTFITS);
      localStorage.removeItem(LS_SETTINGS);
    } catch (_) {}
  },

  async health() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return {
        status: 'ok',
        demo_mode: true,
        lan_ip: location.host || 'demo',
        matting: { server_ai_matting: false, browser_matting: true },
        tryon: { configured: false, provider: 'none' },
      };
    }
    return request('/api/health');
  },

  async exportAll() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return {
        mode: 'demo',
        items: readLS(LS_ITEMS, createDemoItems),
        models: readLS(LS_MODELS, getDemoModelsInit),
        outfits: readLS(LS_OUTFITS, () => []),
      };
    }
    return request('/api/export');
  },

  // Items
  async listItems(params = {}) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return readLS(LS_ITEMS, createDemoItems);
    }
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'all') q.set(k, v);
    });
    const qs = q.toString();
    return request(`/api/items${qs ? `?${qs}` : ''}`);
  },

  async createItem(payload) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const items = readLS(LS_ITEMS, createDemoItems);
      const created = {
        id: uid('item'),
        name: payload.name || 'Untitled Item',
        category: payload.category || 'top',
        color_name: payload.color_name || '米白',
        color_hex: payload.color_hex || '#F3EEE6',
        seasons: payload.seasons || ['春', '秋'],
        brand: payload.brand || '',
        source_url: payload.source_url || '',
        notes: payload.notes || '',
        image_url: payload.image_data || payload.image_url || '',
        original_image_url: payload.original_image_data || '',
        is_demo: false,
        favorite: false,
        wear_count: 0,
        created_at: new Date().toISOString().slice(0, 19),
      };
      items.unshift(created);
      writeLS(LS_ITEMS, items);
      return created;
    }
    return request('/api/items', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateItem(id, payload) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const items = readLS(LS_ITEMS, createDemoItems);
      const idx = items.findIndex((i) => i.id === id);
      if (idx < 0) throw new Error('Item not found');
      const updated = { ...items[idx], ...payload };
      if (payload.image_data) {
        updated.image_url = payload.image_data;
        delete updated.image_data;
      }
      if (payload.name && items[idx].name_en && payload.name !== items[idx].name) {
        updated.name_en = payload.name;
      }
      items[idx] = updated;
      writeLS(LS_ITEMS, items);
      return updated;
    }
    return request(`/api/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  },

  async deleteItem(id) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const items = readLS(LS_ITEMS, createDemoItems).filter((i) => i.id !== id);
      writeLS(LS_ITEMS, items);
      return { ok: true };
    }
    return request(`/api/items/${id}`, { method: 'DELETE' });
  },

  async clearDemoItems() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const items = readLS(LS_ITEMS, createDemoItems).filter((i) => !i.is_demo);
      writeLS(LS_ITEMS, items);
      return { ok: true };
    }
    return request('/api/items/clear-demo', { method: 'POST' });
  },

  // Models
  async listModels() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return { models: readLS(LS_MODELS, getDemoModelsInit) };
    }
    return request('/api/models');
  },

  async createModel(payload) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const models = readLS(LS_MODELS, getDemoModelsInit);
      if (payload.is_active) models.forEach((m) => (m.is_active = false));
      const created = {
        id: uid('model'),
        name: payload.name || 'My Full-Body Photo',
        height_cm: Number(payload.height_cm) || 165,
        image_url: payload.image_data || '',
        is_builtin: false,
        is_active: Boolean(payload.is_active),
        created_at: new Date().toISOString().slice(0, 19),
      };
      models.unshift(created);
      writeLS(LS_MODELS, models);
      return created;
    }
    return request('/api/models', { method: 'POST', body: JSON.stringify(payload) });
  },

  async activateModel(id) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const models = readLS(LS_MODELS, getDemoModelsInit);
      models.forEach((m) => (m.is_active = m.id === id));
      writeLS(LS_MODELS, models);
      return { ok: true };
    }
    return request(`/api/models/${encodeURIComponent(id)}/activate`, { method: 'POST' });
  },

  async deleteModel(id) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const models = readLS(LS_MODELS, getDemoModelsInit).filter((m) => m.id !== id);
      writeLS(LS_MODELS, models);
      return { ok: true };
    }
    return request(`/api/models/${id}`, { method: 'DELETE' });
  },

  // Outfits
  async listOutfits() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return readLS(LS_OUTFITS, createDemoOutfits);
    }
    return request('/api/outfits');
  },

  async createOutfit(payload) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const outfits = readLS(LS_OUTFITS, createDemoOutfits);
      const created = {
        id: uid('look'),
        name: payload.name || 'OOTD Look',
        occasion: payload.occasion || '日常通勤',
        season: payload.season || 'Spring/Fall',
        model_id: payload.model_id || 'flatlay',
        layers: payload.layers || [],
        preview_url: payload.preview_data || '',
        worn_date: payload.worn_date || new Date().toISOString().slice(0, 10),
        notes: payload.notes || '',
        created_at: new Date().toISOString().slice(0, 19),
      };
      outfits.unshift(created);
      writeLS(LS_OUTFITS, outfits);
      return created;
    }
    return request('/api/outfits', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteOutfit(id) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const outfits = readLS(LS_OUTFITS, createDemoOutfits).filter((o) => o.id !== id);
      writeLS(LS_OUTFITS, outfits);
      return { ok: true };
    }
    return request(`/api/outfits/${id}`, { method: 'DELETE' });
  },

  // Matting & Try-On
  async serverAiMatting(imageData, category = 'auto') {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return {
        ok: false,
        message:
          getLang() === 'en'
            ? 'Static Demo Mode uses instant browser-side Auto-Cutout. Self-host the Python backend to enable local rembg AI garment segmentation.'
            : '当前为在线演示模式，已自动使用浏览器端智能抠图；本地启动 Python 后端可启用 rembg 深度服装语义分割。',
      };
    }
    return request('/api/matting/ai', {
      method: 'POST',
      body: JSON.stringify({ image_data: imageData, category }),
    });
  },

  async fetchImage(url) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return {
        ok: false,
        message:
          getLang() === 'en'
            ? 'Remote URL fetching requires the local Python proxy (due to browser CORS). Please drag & drop or upload a local image file instead!'
            : '在线静态模式受浏览器跨域限制暂不支持直链抓取，请直接点击或拖拽本地图片体验浏览器秒级抠图！',
      };
    }
    return request('/api/fetch-image', { method: 'POST', body: JSON.stringify({ url }) });
  },

  async runTryOn(payload) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      return {
        ok: true,
        preview_data: payload.composite_preview || '',
        message:
          getLang() === 'en'
            ? 'Rendered your HD outfit board directly in the browser! External realistic AI Try-On APIs (DashScope / Replicate IDM-VTON / custom webhook) are supported via the pluggable Python backend in self-hosted mode.'
            : '已在浏览器生成高清穿搭合成板！如需调用阿里云通义万相 / Replicate IDM-VTON 进行 AI 真实上身渲染，可在本地全栈版中配置 API Key 一键启用。',
      };
    }
    return request('/api/tryon', { method: 'POST', body: JSON.stringify(payload) });
  },

  // Settings
  async getSettings() {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const saved = readLS(LS_SETTINGS, () => ({ tryon_provider: 'none', tryon_endpoint: '' }));
      return {
        settings: saved,
        tryon: { configured: false, provider: saved.tryon_provider || 'none' },
      };
    }
    return request('/api/settings');
  },

  async saveSettings(values) {
    const mode = await detectBackend();
    if (mode === 'demo') {
      const saved = readLS(LS_SETTINGS, () => ({}));
      const next = {
        ...saved,
        tryon_provider: values.tryon_provider || 'none',
        tryon_endpoint: values.tryon_endpoint || '',
      };
      writeLS(LS_SETTINGS, next);
      return { ok: true, tryon: { configured: false, provider: next.tryon_provider } };
    }
    return request('/api/settings', { method: 'POST', body: JSON.stringify({ values }) });
  },
};
