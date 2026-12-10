import { api } from './api.js';
import { createDefaultStarterLayers } from './demoData.js';
import {
  CATEGORIES,
  FASHION_COLORS,
  OCCASIONS,
  SEASONS,
  UPLOAD_CATEGORIES,
  analyzeColorHarmony,
  getCategoryLabel,
  getCategoryMeta,
  getColorLabel,
} from './categories.js';
import { FittingStage } from './canvas.js';
import { SmartMattingEngine } from './matting.js';
import { BUILTIN_SCENES, getBuiltinScene } from './scenes.js';
import {
  fetchWeatherForCoords,
  geocodeCity,
  getDressingAdvice,
  loadSavedCity,
  saveCity,
  weatherCodeToEmoji,
} from './weather.js';
import {
  formatOccasion,
  formatSeason,
  formatSeasonRange,
  getDisplayText,
  getLang,
  initLanguage,
  t,
  toggleLang,
  translateGarmentName,
  translateOutfitName,
} from './i18n.js';

const $ = (id) => document.getElementById(id);

const COAT_HANGER_SVG = `
  <svg class="hanger-svg" viewBox="0 0 120 42" aria-hidden="true">
    <path d="M60 3 C60 1 67 1 67 7 C67 11 60 12 60 17" fill="none" stroke="#9B836B" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M60 17 L12 37 C9 38.5 10 41 14 41 L106 41 C110 41 111 38.5 108 37 Z" fill="none" stroke="#C5A888" stroke-width="3.4" stroke-linejoin="round"/>
  </svg>
`;

const CLIP_HANGER_SVG = `
  <svg class="hanger-svg" viewBox="0 0 120 38" aria-hidden="true">
    <path d="M60 3 C60 1 67 1 67 7 C67 11 60 12 60 17" fill="none" stroke="#9B836B" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="22" y1="22" x2="98" y2="22" stroke="#C5A888" stroke-width="4" stroke-linecap="round"/>
    <rect x="28" y="20" width="9" height="14" rx="2" fill="#8C735B"/>
    <rect x="83" y="20" width="9" height="14" rx="2" fill="#8C735B"/>
  </svg>
`;

const state = {
  view: 'fitting',
  items: [],
  outfits: [],
  customModels: [],
  activeModelId: '',
  pickerCategory: 'all',
  pickerSeason: 'all',
  pickerSearch: '',
  wardrobeCategory: 'all',
  wardrobeSeason: 'all',
  wardrobeColor: 'all',
  wardrobeSearch: '',
  health: null,
  settingsRes: null,

  // Upload & matting studio state
  uploadQueue: [],
  queueIndex: -1,
  editingExistingItemId: null,
  mattingTool: 'ai',
  uploadColor: FASHION_COLORS[0],
  uploadSeasons: ['春', '秋'],
  isErasing: false,

  // Detail modal state
  detailItemId: null,
  detailColor: FASHION_COLORS[0],
  detailSeasons: ['春', '秋'],

  pendingComposite: '',

  // Live weather state
  weatherCity: null,
  weatherData: null,

  // Scene background state
  sceneId: 'studio',
  customSceneUrl: '',
  sceneBlur: 0,
  sceneSoften: 0,
};

const mattingEngine = new SmartMattingEngine();
let stage = null;

function itemDisplayName(item) {
  return translateGarmentName(item?.name, item?.name_en);
}

// ==================== TOAST ====================
let toastTimer = null;
function showToast(msg, duration = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

// ==================== I18N SYNC ====================
function applyTranslations() {
  const lang = getLang();
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = t('pageTitle');

  const langBtn = $('btnToggleLang');
  if (langBtn) langBtn.textContent = lang === 'en' ? '中文' : 'EN';

  const demoBadge = $('demoModeBadge');
  if (demoBadge) demoBadge.style.display = api.isDemoMode() ? 'inline-flex' : 'none';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const key = el.getAttribute('data-i18n-ph');
    if (key) el.placeholder = t(key);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.title = t(key);
  });

  initStaticSelects();

  if (!$('modelNameInput').value || $('modelNameInput').value === '我的真人全身照' || $('modelNameInput').value === 'My Full-Body Photo') {
    $('modelNameInput').value = t('modelNameDefault');
  }
  if ($('outfitSeasonInput').value === '春秋' || $('outfitSeasonInput').value === 'Spring/Fall') {
    $('outfitSeasonInput').value = t('outfitSeasonDefault');
  }

  if (state.health) {
    renderSystemInfo(state.health, state.settingsRes);
  }
  if (stage) {
    stage.render();
    renderLayerControls(stage.getSelectedLayer());
  }
  renderWeatherStrip();
  renderScenePresets();
  renderAll();
}

// ==================== INITIALIZATION ====================
async function init() {
  await api.initMode();
  initLanguage(api.isDemoMode());

  bindNavigation();
  bindFittingEvents();
  bindWeatherAndSceneEvents();
  bindWardrobeEvents();
  bindUploadEvents();
  bindDetailEvents();
  bindModelAndSettingsEvents();
  registerServiceWorker();

  $('btnToggleLang')?.addEventListener('click', () => {
    toggleLang();
    applyTranslations();
  });

  stage = new FittingStage($('fittingStage'), {
    onChange: () => {
      renderHangingCloset();
      renderHarmonyBar();
      $('stageHint').style.display = stage.getLayers().length ? 'none' : 'block';
    },
    onSelect: (layer) => {
      renderLayerControls(layer);
    },
  });

  stage.setMode('flatlay');
  applyTranslations();

  loadLiveWeather();
  await loadInitialData();
}

function initStaticSelects() {
  const prevItemCat = $('itemCategorySelect').value || 'top';
  const prevDetailCat = $('detailCategorySelect').value || 'top';
  const prevPickerSeason = state.pickerSeason || 'all';
  const prevWardrobeSeason = state.wardrobeSeason || 'all';
  const prevWardrobeColor = state.wardrobeColor || 'all';
  const prevOccasion = $('outfitOccasionSelect').value || OCCASIONS[0];

  const catOpts = UPLOAD_CATEGORIES.map(
    (c) => `<option value="${c.id}">${c.icon} ${getCategoryLabel(c)}</option>`
  ).join('');
  $('itemCategorySelect').innerHTML = catOpts;
  $('detailCategorySelect').innerHTML = catOpts;
  $('itemCategorySelect').value = prevItemCat;
  $('detailCategorySelect').value = prevDetailCat;

  $('pickerSeasonFilter').innerHTML =
    `<option value="all">${t('seasonAllShort')}</option>` +
    SEASONS.map((s) => `<option value="${s}">${formatSeason(s, false)}</option>`).join('');
  $('pickerSeasonFilter').value = prevPickerSeason;

  $('wardrobeSeasonFilter').innerHTML =
    `<option value="all">${t('seasonAllLong')}</option>` +
    SEASONS.map((s) => `<option value="${s}">${formatSeason(s, true)}</option>`).join('');
  $('wardrobeSeasonFilter').value = prevWardrobeSeason;

  $('wardrobeColorFilter').innerHTML =
    `<option value="all">${t('colorAll')}</option>` +
    FASHION_COLORS.map((c) => `<option value="${c.name}">${getColorLabel(c.name)}</option>`).join('');
  $('wardrobeColorFilter').value = prevWardrobeColor;

  $('outfitOccasionSelect').innerHTML = OCCASIONS.map(
    (o) => `<option value="${o}">${formatOccasion(o)}</option>`
  ).join('');
  $('outfitOccasionSelect').value = prevOccasion;
}

async function loadInitialData() {
  try {
    const [health, items, modelsRes, outfits, settingsRes] = await Promise.all([
      api.health(),
      api.listItems(),
      api.listModels(),
      api.listOutfits(),
      api.getSettings(),
    ]);

    state.health = health;
    state.settingsRes = settingsRes;
    state.items = items;
    state.customModels = modelsRes.models || [];
    state.outfits = outfits || [];

    const activeCustom = state.customModels.find((m) => m.is_active) || state.customModels[0];
    state.activeModelId = activeCustom ? activeCustom.id : '';

    applyActiveModel();
    renderAll();
    renderSystemInfo(health, settingsRes);

    // Auto-load the curated 0-10°C OOTD on startup (both Local & Demo modes) instead of mismatched first items
    if (stage.getLayers().length === 0 && state.items.length > 0) {
      const targetOutfit =
        state.outfits.find((o) => (o.name || '').includes('0-10')) || state.outfits[0];
      if (targetOutfit && Array.isArray(targetOutfit.layers) && targetOutfit.layers.length > 0) {
        stage.loadLayers(targetOutfit.layers);
      } else if (api.isDemoMode()) {
        stage.loadLayers(createDefaultStarterLayers());
      }
      stage.selectLayer(null);
    }
  } catch (err) {
    console.error(err);
    showToast(`${err.message}`, 4000);
  }
}

function getActiveModelObject() {
  if (!state.customModels.length) return null;
  return state.customModels.find((m) => m.id === state.activeModelId) || state.customModels[0];
}

function applyActiveModel() {
  const m = getActiveModelObject();
  stage.setModel(m ? m.image_url : '');
}

function renderAll() {
  renderCategoryPills('pickerCategoryPills', state.pickerCategory);
  renderCategoryPills('wardrobeCategoryPills', state.wardrobeCategory);
  renderHangingCloset();
  renderWardrobeGrid();
  renderLookbookGrid();
  renderModelsGrid();
  renderHarmonyBar();
}

function renderSystemInfo(health, settingsRes) {
  const isDemo = api.isDemoMode();
  $('pwaSubText').textContent = isDemo ? t('pwaSubDemo') : t('pwaSubLocal');

  if (isDemo) {
    $('lanUrlText').textContent = location.href.split('?')[0];
  } else {
    const port = location.port || '8000';
    const ip = health?.lan_ip || location.hostname;
    $('lanUrlText').textContent = `http://${ip}:${port}`;
  }

  const resetBtn = $('btnResetDemo');
  if (resetBtn) resetBtn.style.display = isDemo ? 'inline-flex' : 'none';

  const mattingBadge = $('mattingCapBadge');
  if (health?.matting?.server_ai_matting) {
    mattingBadge.textContent = t('mattingServerReady');
  } else {
    mattingBadge.textContent = t('mattingBrowserReady');
  }

  const tryon = settingsRes?.tryon || health?.tryon;
  const s = settingsRes?.settings || {};
  $('tryonProviderSelect').value = s.tryon_provider || 'none';
  $('tryonEndpointInput').value = s.tryon_endpoint || '';
  $('tryonApiKeyInput').value = '';
  $('tryonApiKeyInput').placeholder = s.tryon_api_key_masked
    ? t('tryonKeySavedPh', s.tryon_api_key_masked)
    : t('tryonKeyPh');
  if (isDemo) {
    $('tryonStatusBadge').textContent = t('tryonStatusDemo');
  } else {
    $('tryonStatusBadge').textContent = tryon?.configured ? t('tryonStatusReady') : t('tryonStatusUnset');
  }
}

// ==================== NAVIGATION ====================
function switchView(viewName) {
  state.view = viewName;
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${viewName}`)?.classList.add('active');
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === viewName);
  });
}

function bindNavigation() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
}

// ==================== CATEGORY PILLS ====================
function renderCategoryPills(containerId, activeId) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = CATEGORIES.map((c) => {
    const count =
      c.id === 'all'
        ? state.items.length
        : state.items.filter((i) => i.category === c.id).length;
    return `
      <button class="pill${activeId === c.id ? ' active' : ''}" data-cat="${c.id}">
        ${c.icon} ${getCategoryLabel(c)}<span class="count">${count}</span>
      </button>
    `;
  }).join('');

  el.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      if (containerId === 'pickerCategoryPills') {
        state.pickerCategory = cat;
        renderCategoryPills(containerId, cat);
        renderHangingCloset();
      } else {
        state.wardrobeCategory = cat;
        renderCategoryPills(containerId, cat);
        renderWardrobeGrid();
      }
    });
  });
}

// ==================== LEFT: WALK-IN HANGING CLOSET ====================
function renderHangingCloset() {
  const container = $('hangingClosetBody');
  const q = state.pickerSearch.trim().toLowerCase();

  const filtered = state.items.filter((i) => {
    if (state.pickerCategory !== 'all' && i.category !== state.pickerCategory) return false;
    if (state.pickerSeason !== 'all' && !(i.seasons || []).includes(state.pickerSeason)) return false;
    if (
      q &&
      !(
        (i.name || '').toLowerCase().includes(q) ||
        itemDisplayName(i).toLowerCase().includes(q) ||
        (i.color_name || '').toLowerCase().includes(q) ||
        getColorLabel(i.color_name).toLowerCase().includes(q) ||
        (i.notes || '').toLowerCase().includes(q)
      )
    ) {
      return false;
    }
    return true;
  });

  $('closetCountBadge').textContent = t('closetSubtitle', filtered.length, state.items.length);

  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">
      <div class="empty-ico">🚪</div>
      <div>${t('closetEmpty')}</div>
    </div>`;
    return;
  }

  const renderHangerSlot = (item, hangerSvg) => {
    const worn = stage?.hasItem(item.id);
    const label = itemDisplayName(item);
    return `
      <div class="hanger-slot${worn ? ' is-worn' : ''}" data-id="${item.id}" title="${escapeHtml(label)}">
        <span class="slot-worn-badge">${t('wornBadgeHanger')}</span>
        <button class="slot-edit-btn" data-edit="${item.id}" title="${t('editGarmentTitle')}">✎</button>
        ${hangerSvg}
        <div class="hanger-garment">
          <img src="${item.image_url}" alt="${escapeHtml(label)}" loading="lazy" />
        </div>
        <div class="slot-label">
          <span class="swatch-dot" style="width:9px;height:9px;background:${item.color_hex || '#DDD'}"></span>
          <span class="slot-text">${escapeHtml(label)}</span>
        </div>
      </div>
    `;
  };

  const renderShelfSlot = (item) => {
    const worn = stage?.hasItem(item.id);
    const label = itemDisplayName(item);
    return `
      <div class="shelf-slot${worn ? ' is-worn' : ''}" data-id="${item.id}" title="${escapeHtml(label)}">
        <span class="slot-worn-badge">${t('wornBadgeShelf')}</span>
        <button class="slot-edit-btn" data-edit="${item.id}" title="${t('editGarmentTitle')}">✎</button>
        <div class="shelf-item-img">
          <img src="${item.image_url}" alt="${escapeHtml(label)}" loading="lazy" />
        </div>
        <div class="slot-label">
          <span class="swatch-dot" style="width:9px;height:9px;background:${item.color_hex || '#DDD'}"></span>
          <span class="slot-text">${escapeHtml(label)}</span>
        </div>
      </div>
    `;
  };

  const sections = [
    {
      id: 'shelf-top',
      title: t('secTopShelf'),
      type: 'shelf',
      items: filtered.filter((i) => ['hat', 'bag', 'accessory'].includes(i.category)),
    },
    {
      id: 'rail-top',
      title: t('secTopRail'),
      type: 'coat-rail',
      items: filtered.filter((i) => ['top', 'outerwear', 'dress', 'scarf'].includes(i.category)),
    },
    {
      id: 'rail-bottom',
      title: t('secBottomRail'),
      type: 'clip-rail',
      items: filtered.filter((i) => i.category === 'bottom'),
    },
    {
      id: 'rack-shoes',
      title: t('secShoes'),
      type: 'shelf',
      items: filtered.filter((i) => i.category === 'shoes'),
    },
  ].filter((sec) => sec.items.length > 0);

  container.innerHTML = sections
    .map((sec) => {
      if (sec.type === 'coat-rail' || sec.type === 'clip-rail') {
        const hanger = sec.type === 'clip-rail' ? CLIP_HANGER_SVG : COAT_HANGER_SVG;
        return `
          <div class="closet-section">
            <div class="closet-section-head">
              <span class="closet-section-title">${sec.title}</span>
              <span class="closet-section-count">${t('itemCountUnit', sec.items.length)}</span>
            </div>
            <div class="closet-rail-bar"></div>
            <div class="closet-rail-grid">
              ${sec.items.map((it) => renderHangerSlot(it, hanger)).join('')}
            </div>
          </div>
        `;
      }
      return `
        <div class="closet-section">
          <div class="closet-section-head">
            <span class="closet-section-title">${sec.title}</span>
            <span class="closet-section-count">${t('itemCountUnit', sec.items.length)}</span>
          </div>
          <div class="closet-shelf-grid">
            ${sec.items.map((it) => renderShelfSlot(it)).join('')}
          </div>
          <div class="closet-wood-ledge"></div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('.hanger-slot, .shelf-slot').forEach((slot) => {
    slot.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.slot-edit-btn');
      const item = state.items.find((i) => i.id === slot.dataset.id);
      if (!item) return;
      if (editBtn) {
        e.stopPropagation();
        openItemDetailModal(item);
        return;
      }
      const added = stage.toggleItem(item);
      const label = itemDisplayName(item);
      showToast(added ? t('toastPutOn', label) : t('toastPutBack', label), 1200);
    });
  });
}

// ==================== RIGHT: FITTING ROOM ====================
function renderLayerControls(layer) {
  const box = $('layerControls');
  if (!layer) {
    box.className = 'layer-controls empty';
    box.innerHTML = t('layerEmptyHint');
    return;
  }
  const label = itemDisplayName(layer);
  box.className = 'layer-controls';
  box.innerHTML = `
    <div class="layer-controls-head">
      <span>${escapeHtml(t('lcEditing', label))}</span>
      <button id="lcRemove" class="btn btn-danger btn-sm">${t('lcRemove')}</button>
    </div>
    <div class="layer-sliders">
      <div class="slider-group">
        <label>${t('lcScale')}<strong>${Math.round(layer.scale * 100)}%</strong></label>
        <input id="lcScale" type="range" min="40" max="200" value="${Math.round(layer.scale * 100)}" />
      </div>
      <div class="slider-group">
        <label>${t('lcRotate')}<strong>${layer.rotation}°</strong></label>
        <input id="lcRotate" type="range" min="-45" max="45" value="${layer.rotation}" />
      </div>
    </div>
    <div class="layer-btns">
      <button id="lcUp" class="btn btn-soft btn-sm">${t('lcUp')}</button>
      <button id="lcDown" class="btn btn-soft btn-sm">${t('lcDown')}</button>
      <button id="lcFlip" class="btn btn-soft btn-sm">${t('lcFlip')}</button>
      <button id="lcReset" class="btn btn-soft btn-sm">${t('lcReset')}</button>
    </div>
  `;

  $('lcScale').addEventListener('input', (e) => {
    stage.updateSelected({ scale: Number(e.target.value) / 100 });
  });
  $('lcRotate').addEventListener('input', (e) => {
    stage.updateSelected({ rotation: Number(e.target.value) });
  });
  $('lcUp').addEventListener('click', () => stage.moveSelectedLayerZ(8));
  $('lcDown').addEventListener('click', () => stage.moveSelectedLayerZ(-8));
  $('lcFlip').addEventListener('click', () => stage.updateSelected({ flipX: !layer.flipX }));
  $('lcReset').addEventListener('click', () => stage.resetSelectedPosition());
  $('lcRemove').addEventListener('click', () => stage.removeSelected());
}

function renderHarmonyBar() {
  const layers = stage ? stage.getLayers() : [];
  const swatchEl = $('harmonySwatches');
  const seen = new Set();
  const swatches = [];
  for (const l of layers) {
    if (!seen.has(l.color_name)) {
      seen.add(l.color_name);
      swatches.push({ name: getColorLabel(l.color_name), hex: l.color_hex || '#DDD' });
    }
  }
  swatchEl.innerHTML = swatches.length
    ? swatches
        .map((s) => `<span class="swatch-dot" style="background:${s.hex}" title="${escapeHtml(s.name)}"></span>`)
        .join('')
    : '<span class="swatch-dot" style="background:#EAE4DC"></span>';

  const result = analyzeColorHarmony(layers);
  $('harmonyTitle').textContent = result.title;
  $('harmonyDesc').textContent = result.desc;
}

function bindFittingEvents() {
  $('pickerSearch').addEventListener('input', (e) => {
    state.pickerSearch = e.target.value;
    renderHangingCloset();
  });

  $('pickerSeasonFilter').addEventListener('change', (e) => {
    state.pickerSeason = e.target.value;
    renderHangingCloset();
  });

  $('btnModeFlatlay').addEventListener('click', () => {
    stage.setMode('flatlay');
    $('btnModeFlatlay').classList.add('active');
    $('btnModeModel').classList.remove('active');
  });

  $('btnModeModel').addEventListener('click', () => {
    const m = getActiveModelObject();
    if (!m) {
      showToast(t('toastNeedModel'), 3200);
      switchView('models');
      return;
    }
    stage.setMode('model');
    $('btnModeModel').classList.add('active');
    $('btnModeFlatlay').classList.remove('active');
  });

  $('btnAutoAlign').addEventListener('click', () => {
    stage.autoArrangeAll();
    showToast(t('toastAligned'), 1500);
  });

  $('btnClearStage').addEventListener('click', () => {
    stage.clearAll();
    showToast(t('toastCleared'));
  });

  $('btnRandomLook').addEventListener('click', () => {
    if (!state.items.length) return showToast(t('toastEmptyCloset'));
    stage.clearAll();
    const pick = (cat) => {
      const list = state.items.filter((i) => i.category === cat);
      return list.length ? list[Math.floor(Math.random() * list.length)] : null;
    };

    const dresses = state.items.filter((i) => i.category === 'dress');
    if (dresses.length && Math.random() < 0.28) {
      stage.toggleItem(pick('dress'));
    } else {
      const top = pick('top');
      const bottom = pick('bottom');
      if (top) stage.toggleItem(top);
      if (bottom) stage.toggleItem(bottom);
    }

    if (Math.random() < 0.6) {
      const outer = pick('outerwear');
      if (outer) stage.toggleItem(outer);
    }
    for (const optCat of ['shoes', 'bag']) {
      const item = pick(optCat);
      if (item) stage.toggleItem(item);
    }
    if (Math.random() < 0.45) {
      const hat = pick('hat');
      if (hat) stage.toggleItem(hat);
    }
    stage.selectLayer(null);
    showToast(t('toastRandomDone'));
  });

  // Save outfit
  $('btnSaveLook').addEventListener('click', async () => {
    if (!stage.getLayers().length) return showToast(t('toastPickBeforeSave'));
    const prevSelected = stage.selectedUid;
    stage.selectLayer(null);
    state.pendingComposite = await stage.renderCompositePng(680, 1000);
    if (prevSelected) stage.selectLayer(prevSelected);

    $('outfitPreviewImg').src = state.pendingComposite;
    const today = new Date();
    $('outfitNameInput').value =
      getLang() === 'en'
        ? `OOTD · ${today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
        : `${today.getMonth() + 1}月${today.getDate()}日 OOTD`;
    $('outfitSeasonInput').value = t('outfitSeasonDefault');
    $('saveOutfitModal').classList.add('open');
  });

  const closeSaveOutfit = () => $('saveOutfitModal').classList.remove('open');
  $('btnCloseSaveOutfit').addEventListener('click', closeSaveOutfit);
  $('btnCancelSaveOutfit').addEventListener('click', closeSaveOutfit);

  $('btnConfirmSaveOutfit').addEventListener('click', async () => {
    try {
      const created = await api.createOutfit({
        name: $('outfitNameInput').value.trim() || 'OOTD Look',
        occasion: $('outfitOccasionSelect').value,
        season: $('outfitSeasonInput').value.trim() || t('outfitSeasonDefault'),
        model_id: state.activeModelId || 'flatlay',
        layers: stage.getLayers(),
        preview_data: state.pendingComposite,
        worn_date: new Date().toISOString().slice(0, 10),
        notes: $('outfitNotesInput').value.trim(),
      });
      state.outfits.unshift(created);
      renderLookbookGrid();
      closeSaveOutfit();
      showToast(t('toastOutfitSaved'));
    } catch (err) {
      showToast(err.message);
    }
  });

  // AI Virtual Try-On
  $('btnAiTryOn').addEventListener('click', async () => {
    const layers = stage.getLayers();
    if (!layers.length) return showToast(t('toastPickBeforeTryon'));

    $('tryonModal').classList.add('open');
    $('tryonResultBox').innerHTML = `<div style="padding:32px;color:var(--ink-soft);">${t('tryonLoading')}</div>`;
    $('tryonStatusText').textContent = '';

    const composite = await stage.renderCompositePng(720, 1060);
    state.pendingComposite = composite;
    const modelObj = getActiveModelObject();

    $('tryonGarmentsSummary').innerHTML = layers
      .map((l) => `<span class="tag">${getCategoryMeta(l.category).icon} ${escapeHtml(itemDisplayName(l))}</span>`)
      .join('');

    try {
      const res = await api.runTryOn({
        model_image: modelObj ? modelObj.image_url : '',
        garments: layers.map((l) => ({
          id: l.itemId,
          name: itemDisplayName(l),
          category: l.category,
          image_url: l.image_url,
        })),
        composite_preview: composite,
      });

      const imgSrc = res.result_image || res.preview_data || composite;
      $('tryonResultBox').innerHTML = `
        <img src="${imgSrc}" alt="Outfit Preview" style="max-height: 380px; max-width: 100%; border-radius: 14px; border: 1px solid var(--border);" />
      `;
      $('tryonStatusText').textContent = res.message || '';
    } catch (err) {
      $('tryonResultBox').innerHTML = `<img src="${composite}" style="max-height: 360px; border-radius: 14px;" />`;
      $('tryonStatusText').textContent = err.message;
    }
  });

  $('btnCloseTryon').addEventListener('click', () => $('tryonModal').classList.remove('open'));
  $('btnGoTryonSettings').addEventListener('click', () => {
    $('tryonModal').classList.remove('open');
    switchView('models');
  });
  $('btnDownloadComposite').addEventListener('click', () => {
    if (!state.pendingComposite) return;
    const a = document.createElement('a');
    a.href = state.pendingComposite;
    a.download = `atelier_ootd_${Date.now()}.png`;
    a.click();
  });
}

// ==================== LIVE WEATHER & SCENE BACKGROUNDS ====================
function renderWeatherStrip() {
  const city = state.weatherCity;
  const data = state.weatherData;
  const lang = getLang();
  const iconEl = $('weatherIcon');
  const titleEl = $('weatherCityTemp');
  const rangeEl = $('weatherRange');
  const adviceEl = $('weatherAdvice');
  if (!iconEl || !titleEl) return;

  const cityName = city ? (lang === 'en' ? city.name : (city.name_zh || city.name)) : (lang === 'en' ? 'San Francisco' : '上海');
  if (!data) {
    iconEl.textContent = '🌤️';
    titleEl.textContent = cityName;
    rangeEl.textContent = '';
    adviceEl.textContent = t('weatherLoading');
    return;
  }
  if (data.offline) {
    iconEl.textContent = '🌤️';
    titleEl.textContent = cityName;
    rangeEl.textContent = '';
    adviceEl.textContent = t('weatherOffline');
    return;
  }

  iconEl.textContent = weatherCodeToEmoji(data.code);
  titleEl.textContent = `${cityName} · ${data.temp}°C`;
  rangeEl.textContent = `${data.low}°–${data.high}°C`;
  adviceEl.textContent = getDressingAdvice(data.temp, lang);
}

async function loadLiveWeather(cityOverride = null) {
  state.weatherCity = cityOverride || loadSavedCity(api.isDemoMode());
  renderWeatherStrip();
  try {
    const data = await fetchWeatherForCoords(state.weatherCity.lat, state.weatherCity.lon);
    state.weatherData = data;
  } catch (_) {
    state.weatherData = { offline: true };
  }
  renderWeatherStrip();
}

function applySceneToStage() {
  if (!stage) return;
  let imageUrl = '';
  if (state.sceneId === 'custom' && state.customSceneUrl) {
    imageUrl = state.customSceneUrl;
  } else {
    imageUrl = getBuiltinScene(state.sceneId).image_url;
  }
  stage.setScene({
    imageUrl,
    blur: state.sceneBlur,
    soften: state.sceneSoften / 100,
  });
}

function renderScenePresets() {
  const row = $('scenePresetRow');
  if (!row) return;
  const lang = getLang();
  const chips = BUILTIN_SCENES.map((s) => {
    const label = lang === 'en' ? s.name_en : s.name;
    return `<button type="button" class="scene-chip${state.sceneId === s.id ? ' active' : ''}" data-scene="${s.id}">${s.icon} ${label}</button>`;
  });
  if (state.customSceneUrl) {
    chips.push(
      `<button type="button" class="scene-chip${state.sceneId === 'custom' ? ' active' : ''}" data-scene="custom">${t('sceneCustomChip')}</button>`
    );
  }
  row.innerHTML = chips.join('');
  row.querySelectorAll('.scene-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.sceneId = btn.dataset.scene;
      renderScenePresets();
      applySceneToStage();
      showToast(t('toastSceneUpdated'), 1400);
    });
  });
}

function bindWeatherAndSceneEvents() {
  $('btnEditCity')?.addEventListener('click', () => {
    const ed = $('weatherCityEditor');
    const show = ed.style.display === 'none';
    ed.style.display = show ? 'flex' : 'none';
    if (show) $('weatherCityInput').focus();
  });

  const applyCitySearch = async () => {
    const q = $('weatherCityInput').value.trim();
    if (!q) return;
    try {
      const city = await geocodeCity(q);
      saveCity(city);
      $('weatherCityEditor').style.display = 'none';
      $('weatherCityInput').value = '';
      await loadLiveWeather(city);
    } catch (_) {
      showToast(t('weatherNotFound'), 2800);
    }
  };

  $('btnApplyCity')?.addEventListener('click', applyCitySearch);
  $('weatherCityInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyCitySearch();
  });

  $('btnLocateWeather')?.addEventListener('click', () => {
    if (!navigator.geolocation) return showToast(t('weatherGeoDenied'));
    showToast(t('weatherLocating'), 2000);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const city = {
          name: 'Local',
          name_zh: '当前位置',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        };
        saveCity(city);
        await loadLiveWeather(city);
      },
      () => showToast(t('weatherGeoDenied'), 2800),
      { timeout: 6000 }
    );
  });

  $('btnToggleScene')?.addEventListener('click', () => {
    const panel = $('scenePanel');
    const open = panel.style.display === 'none';
    panel.style.display = open ? 'flex' : 'none';
    $('btnToggleScene').classList.toggle('active', open);
    if (open) renderScenePresets();
  });

  $('btnUploadScene')?.addEventListener('click', () => $('scenePhotoInput').click());
  $('scenePhotoInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.customSceneUrl = reader.result;
      state.sceneId = 'custom';
      renderScenePresets();
      applySceneToStage();
      showToast(t('toastSceneUploaded'), 1800);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  $('sceneBlurSlider')?.addEventListener('input', (e) => {
    state.sceneBlur = Number(e.target.value);
    $('sceneBlurVal').textContent = `${state.sceneBlur}px`;
    applySceneToStage();
  });

  $('sceneSoftenSlider')?.addEventListener('input', (e) => {
    state.sceneSoften = Number(e.target.value);
    $('sceneSoftenVal').textContent = `${state.sceneSoften}%`;
    applySceneToStage();
  });
}

// ==================== WARDROBE TABLE VIEW ====================
function renderWardrobeGrid() {
  const q = state.wardrobeSearch.trim().toLowerCase();
  const list = state.items.filter((i) => {
    if (state.wardrobeCategory !== 'all' && i.category !== state.wardrobeCategory) return false;
    if (state.wardrobeSeason !== 'all' && !(i.seasons || []).includes(state.wardrobeSeason)) return false;
    if (state.wardrobeColor !== 'all' && i.color_name !== state.wardrobeColor) return false;
    if (
      q &&
      !(
        (i.name || '').toLowerCase().includes(q) ||
        itemDisplayName(i).toLowerCase().includes(q) ||
        (i.brand || '').toLowerCase().includes(q) ||
        (i.color_name || '').toLowerCase().includes(q) ||
        getColorLabel(i.color_name).toLowerCase().includes(q) ||
        (i.notes || '').toLowerCase().includes(q)
      )
    ) {
      return false;
    }
    return true;
  });

  $('wardrobeStats').innerHTML = `
    <span>${t('wardrobeStatsLeft', list.length, state.items.length)}</span>
    <span>${t('wardrobeStatsRight')}</span>
  `;

  const grid = $('wardrobeGrid');
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">
      <div class="empty-ico">🧺</div>
      <div>${t('wardrobeEmpty')}</div>
    </div>`;
    return;
  }

  grid.innerHTML = list
    .map((item) => {
      const cat = getCategoryMeta(item.category);
      const label = itemDisplayName(item);
      const seasonsText = (item.seasons || []).map((s) => formatSeason(s, false)).join('/');
      return `
        <article class="garment-card" data-id="${item.id}">
          <div class="garment-img-box" data-action="detail">
            <span class="garment-cat-tag">${cat.icon} ${getCategoryLabel(cat)}</span>
            <button class="garment-fav-btn" data-action="fav" title="${t('btnFavTitle')}">${item.favorite ? '❤️' : '🤍'}</button>
            <img src="${item.image_url}" alt="${escapeHtml(label)}" loading="lazy" />
          </div>
          <div class="garment-body">
            <div class="garment-title">${escapeHtml(label)}</div>
            <div class="garment-meta">
              <span class="swatch-dot" style="width:12px;height:12px;background:${item.color_hex || '#DDD'}"></span>
              <span>${escapeHtml(getColorLabel(item.color_name))}</span>
              <span>·</span>
              <span>${escapeHtml(seasonsText)}</span>
            </div>
            <div class="garment-actions">
              <button class="btn btn-primary btn-sm" data-action="wear">${t('btnWear')}</button>
              <button class="btn btn-soft btn-sm" data-action="detail">${t('btnEdit')}</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('.garment-card').forEach((card) => {
    const id = card.dataset.id;
    const item = state.items.find((i) => i.id === id);
    if (!item) return;

    card.querySelector('[data-action="fav"]').addEventListener('click', async (e) => {
      e.stopPropagation();
      const updated = await api.updateItem(id, { favorite: !item.favorite });
      Object.assign(item, updated);
      renderWardrobeGrid();
    });

    card.querySelector('[data-action="wear"]').addEventListener('click', () => {
      if (!stage.hasItem(item.id)) stage.toggleItem(item);
      switchView('fitting');
      showToast(t('toastPutOn', itemDisplayName(item)));
    });

    card.querySelectorAll('[data-action="detail"]').forEach((el) => {
      el.addEventListener('click', () => openItemDetailModal(item));
    });
  });
}

function bindWardrobeEvents() {
  $('wardrobeSearch').addEventListener('input', (e) => {
    state.wardrobeSearch = e.target.value;
    renderWardrobeGrid();
  });
  $('wardrobeSeasonFilter').addEventListener('change', (e) => {
    state.wardrobeSeason = e.target.value;
    renderWardrobeGrid();
  });
  $('wardrobeColorFilter').addEventListener('change', (e) => {
    state.wardrobeColor = e.target.value;
    renderWardrobeGrid();
  });
  $('btnWardrobeAdd').addEventListener('click', openUploadModal);
}

// ==================== LOOKBOOK VIEW ====================
function renderLookbookGrid() {
  $('lookbookCount').textContent = t('lookbookCount', state.outfits.length);
  const grid = $('lookbookGrid');
  if (!state.outfits.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">
      <div class="empty-ico">📖</div>
      <div>${t('lookbookEmpty')}</div>
    </div>`;
    return;
  }

  grid.innerHTML = state.outfits
    .map((o) => {
      const displayName = translateOutfitName(o.name);
      const displaySeason = formatSeasonRange(o.season || t('outfitSeasonDefault'));
      return `
      <article class="outfit-card" data-id="${o.id}">
        <div class="outfit-preview">
          ${o.preview_url ? `<img src="${o.preview_url}" alt="${escapeHtml(displayName)}" loading="lazy" />` : ''}
        </div>
        <div class="outfit-info">
          <h3>${escapeHtml(displayName)}</h3>
          <div class="outfit-tags">
            <span class="tag">${escapeHtml(formatOccasion(o.occasion || '日常通勤'))}</span>
            <span class="tag">${escapeHtml(displaySeason)}</span>
            <span class="tag">${t('lookbookPieces', (o.layers || []).length)}</span>
          </div>
          ${o.notes ? `<p style="margin:0 0 8px;font-size:12px;color:var(--ink-soft);">${escapeHtml(o.notes)}</p>` : ''}
          <div class="garment-actions">
            <button class="btn btn-primary btn-sm" data-action="apply">${t('btnApplyLook')}</button>
            <button class="btn btn-danger btn-sm" data-action="del">${t('btnDelete')}</button>
          </div>
        </div>
      </article>
    `;
    })
    .join('');

  grid.querySelectorAll('.outfit-card').forEach((card) => {
    const outfit = state.outfits.find((o) => o.id === card.dataset.id);
    if (!outfit) return;
    const displayName = translateOutfitName(outfit.name);
    card.querySelector('[data-action="apply"]').addEventListener('click', () => {
      stage.loadLayers(outfit.layers || []);
      switchView('fitting');
      showToast(t('toastLookLoaded', displayName));
    });
    card.querySelector('[data-action="del"]').addEventListener('click', async () => {
      if (!confirm(t('confirmDeleteOutfit', displayName))) return;
      await api.deleteOutfit(outfit.id);
      state.outfits = state.outfits.filter((o) => o.id !== outfit.id);
      renderLookbookGrid();
      showToast(t('toastDeleted'));
    });
  });
}

// ==================== UPLOAD & SMART MATTING STUDIO ====================
function openUploadModal() {
  state.uploadQueue = [];
  state.queueIndex = -1;
  state.editingExistingItemId = null;
  state.mattingTool = state.health?.matting?.server_ai_matting ? 'ai' : 'auto';
  $('uploadModalTitle').textContent = t('uploadModalTitle');
  $('btnSaveItem').textContent = t('btnSaveItem');
  $('uploadDropzone').style.display = 'block';
  $('urlFetchRow').style.display = 'flex';
  $('uploadQueueStrip').style.display = 'none';
  $('mattingWorkspace').style.display = 'none';
  $('btnSaveItem').disabled = true;
  $('uploadUrlInput').value = '';
  $('uploadModal').classList.add('open');
}

async function openRecutModalForItem(item) {
  if (!item) return;
  state.editingExistingItemId = item.id;
  state.uploadQueue = [];
  state.queueIndex = 0;

  $('uploadModalTitle').textContent = t('recutModalTitle');
  $('btnSaveItem').textContent = t('btnSaveRecut');
  $('uploadDropzone').style.display = 'none';
  $('urlFetchRow').style.display = 'none';
  $('uploadQueueStrip').style.display = 'none';
  $('mattingWorkspace').style.display = 'grid';
  $('btnSaveItem').disabled = false;

  $('itemNameInput').value = itemDisplayName(item);
  $('itemCategorySelect').value = item.category;
  $('itemLinkInput').value = item.source_url || item.brand || '';
  $('itemNotesInput').value = item.notes || '';

  state.uploadColor =
    FASHION_COLORS.find((c) => c.name === item.color_name) || FASHION_COLORS[0];
  const pickUploadColor = (c) => {
    state.uploadColor = c;
    renderColorPalette('itemColorPalette', c.name, pickUploadColor);
  };
  pickUploadColor(state.uploadColor);

  state.uploadSeasons = [...(item.seasons || ['春', '秋'])];
  renderSeasonChips('itemSeasonChecks', state.uploadSeasons, toggleUploadSeason);

  $('uploadModal').classList.add('open');

  try {
    await mattingEngine.loadForReEdit(item.image_url, item.original_image_url || '');
    syncMattingCanvasPreview();

    // Prepare source data URL so AI Cutout button also works on existing items
    const aiSourceDataUrl = mattingEngine.sourceCanvas.toDataURL('image/png');
    state.uploadQueue = [{ name: item.name, dataUrl: aiSourceDataUrl, sourceUrl: item.source_url || '' }];
    state.queueIndex = 0;

    setMattingTool('erase');
    showToast(t('toastRecutReady'), 3200);
  } catch (err) {
    showToast(err.message, 3500);
  }
}

function closeUploadModal() {
  state.editingExistingItemId = null;
  $('uploadModal').classList.remove('open');
}

function renderColorPalette(containerId, activeColorName, onPick) {
  const el = $(containerId);
  el.innerHTML = FASHION_COLORS.map(
    (c) => `
      <button type="button" class="color-chip${c.name === activeColorName ? ' active' : ''}" data-color="${c.name}">
        <span class="swatch-dot" style="width:12px;height:12px;background:${c.hex}"></span>
        ${getColorLabel(c.name)}
      </button>
    `
  ).join('');
  el.querySelectorAll('.color-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = FASHION_COLORS.find((c) => c.name === btn.dataset.color);
      if (found) onPick(found);
    });
  });
}

function renderSeasonChips(containerId, selectedSeasons, onToggle) {
  const el = $(containerId);
  el.innerHTML = SEASONS.map(
    (s) => `
      <button type="button" class="season-chip${selectedSeasons.includes(s) ? ' active' : ''}" data-s="${s}">
        ${formatSeason(s, false)}
      </button>
    `
  ).join('');
  el.querySelectorAll('.season-chip').forEach((btn) => {
    btn.addEventListener('click', () => onToggle(btn.dataset.s));
  });
}

function syncMattingCanvasPreview() {
  const preview = $('mattingCanvas');
  preview.width = mattingEngine.width;
  preview.height = mattingEngine.height;
  const ctx = preview.getContext('2d');
  ctx.clearRect(0, 0, preview.width, preview.height);
  ctx.drawImage(mattingEngine.workCanvas, 0, 0);
}

async function runServerAiMattingForCurrent() {
  const cur = state.uploadQueue[state.queueIndex];
  if (!cur) return;
  const cat = $('itemCategorySelect').value || 'auto';
  if (api.isDemoMode()) {
    setMattingTool('auto');
    runAutoMattingFromControls();
    showToast(t('toastDemoAiFallback'), 3200);
    return;
  }
  showToast(t('toastAiMatStart'), 3500);
  try {
    const res = await api.serverAiMatting(cur.dataUrl, cat);
    if (!res.ok) {
      showToast(res.message, 4000);
      setMattingTool('auto');
      runAutoMattingFromControls();
      return;
    }
    await mattingEngine.replaceWorkingImage(res.image_data);
    syncMattingCanvasPreview();
    const detectedColor = mattingEngine.extractDominantColor();
    state.uploadColor = detectedColor;
    const pickUploadColor = (c) => {
      state.uploadColor = c;
      renderColorPalette('itemColorPalette', c.name, pickUploadColor);
    };
    pickUploadColor(state.uploadColor);
    showToast(t('toastAiMatDone'));
  } catch (err) {
    showToast(err.message, 3500);
  }
}

async function loadQueueItem(index) {
  const entry = state.uploadQueue[index];
  if (!entry) return;
  state.queueIndex = index;

  $('mattingWorkspace').style.display = 'grid';
  $('btnSaveItem').disabled = false;

  await mattingEngine.loadFromDataUrl(entry.dataUrl);

  const baseName = (entry.name || 'New Garment').replace(/\.[^.]+$/, '').slice(0, 26);
  $('itemNameInput').value = baseName;
  $('itemLinkInput').value = entry.sourceUrl || '';
  $('itemNotesInput').value = '';

  const lower = baseName.toLowerCase();
  if (/帽|beret|hat|cap/.test(lower)) $('itemCategorySelect').value = 'hat';
  else if (/围巾|scarf/.test(lower)) $('itemCategorySelect').value = 'scarf';
  else if (/项链|耳环|配饰|necklace|earring|accessory/.test(lower)) $('itemCategorySelect').value = 'accessory';
  else if (/连衣裙|dress/.test(lower)) $('itemCategorySelect').value = 'dress';
  else if (/羽绒|大衣|风衣|外套|夹克|开衫|scuba|coat|jacket|blazer|trench/.test(lower)) $('itemCategorySelect').value = 'outerwear';
  else if (/裤|短裙|长裙|半身裙|卫裙|蛋糕裙|jeans|skirt|pants|trouser/.test(lower)) $('itemCategorySelect').value = 'bottom';
  else if (/鞋|靴|拖|shoe|boot|sneaker|loafer/.test(lower)) $('itemCategorySelect').value = 'shoes';
  else if (/包|bag|tote|purse/.test(lower)) $('itemCategorySelect').value = 'bag';
  else $('itemCategorySelect').value = 'top';

  state.uploadSeasons = ['春', '秋'];
  renderSeasonChips('itemSeasonChecks', state.uploadSeasons, toggleUploadSeason);
  renderUploadQueueStrip();

  if (state.health?.matting?.server_ai_matting) {
    setMattingTool('ai');
    await runServerAiMattingForCurrent();
  } else {
    setMattingTool('auto');
    runAutoMattingFromControls();
    state.uploadColor = mattingEngine.extractDominantColor();
    const pickUploadColor = (c) => {
      state.uploadColor = c;
      renderColorPalette('itemColorPalette', c.name, pickUploadColor);
    };
    pickUploadColor(state.uploadColor);
  }
}

function toggleUploadSeason(s) {
  if (state.uploadSeasons.includes(s)) {
    if (state.uploadSeasons.length > 1) {
      state.uploadSeasons = state.uploadSeasons.filter((x) => x !== s);
    }
  } else {
    state.uploadSeasons.push(s);
  }
  renderSeasonChips('itemSeasonChecks', state.uploadSeasons, toggleUploadSeason);
}

function runAutoMattingFromControls() {
  const tolerance = Number($('tolSlider').value);
  const feather = Number($('featherSlider').value);
  const removeInterior = $('chkInterior').checked;
  $('tolVal').textContent = tolerance;
  $('featherVal').textContent = feather;

  mattingEngine.autoRemoveBackground({ tolerance, feather, removeInterior });
  syncMattingCanvasPreview();
}

function renderUploadQueueStrip() {
  const strip = $('uploadQueueStrip');
  if (state.uploadQueue.length <= 1) {
    strip.style.display = 'none';
    return;
  }
  strip.style.display = 'flex';
  strip.innerHTML = state.uploadQueue
    .map(
      (q, i) => `
      <button type="button" class="queue-thumb${i === state.queueIndex ? ' active' : ''}" data-idx="${i}" title="${escapeHtml(q.name)}">
        <img src="${q.dataUrl}" alt="" />
      </button>
    `
    )
    .join('');

  strip.querySelectorAll('.queue-thumb').forEach((b) => {
    b.addEventListener('click', () => loadQueueItem(Number(b.dataset.idx)));
  });
}

function setMattingTool(tool) {
  state.mattingTool = tool;
  $('btnServerAiMat').classList.toggle('active', tool === 'ai');
  $('btnToolAuto').classList.toggle('active', tool === 'auto');
  $('btnToolWand').classList.toggle('active', tool === 'wand');
  $('btnToolErase').classList.toggle('active', tool === 'erase');
  const canvas = $('mattingCanvas');
  canvas.style.cursor = tool === 'wand' || tool === 'erase' ? 'crosshair' : 'default';
}

function readFilesToQueue(files) {
  const arr = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
  if (!arr.length) return;
  let loaded = 0;
  const startIdx = state.uploadQueue.length;

  arr.forEach((file) => {
    const reader = new FileReader();
    reader.onload = () => {
      state.uploadQueue.push({ name: file.name, dataUrl: reader.result, sourceUrl: '' });
      loaded++;
      if (loaded === arr.length) {
        loadQueueItem(startIdx);
      }
    };
    reader.readAsDataURL(file);
  });
}

function bindUploadEvents() {
  $('btnOpenUpload').addEventListener('click', openUploadModal);
  $('btnCloseUpload').addEventListener('click', closeUploadModal);
  $('btnCancelUpload').addEventListener('click', closeUploadModal);

  const drop = $('uploadDropzone');
  const input = $('uploadFileInput');
  drop.addEventListener('click', () => input.click());
  input.addEventListener('change', (e) => {
    readFilesToQueue(e.target.files);
    input.value = '';
  });
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('dragover');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('dragover');
    readFilesToQueue(e.dataTransfer.files);
  });

  $('btnFetchUrl').addEventListener('click', async () => {
    const url = $('uploadUrlInput').value.trim();
    if (!url) return showToast(t('toastPasteUrl'));
    showToast(t('toastFetchingImg'));
    try {
      const res = await api.fetchImage(url);
      if (!res.ok) return showToast(res.message, 4000);
      const idx = state.uploadQueue.length;
      state.uploadQueue.push({ name: 'Product Image', dataUrl: res.image_data, sourceUrl: url });
      await loadQueueItem(idx);
    } catch (err) {
      showToast(err.message, 3500);
    }
  });

  $('tolSlider').addEventListener('input', runAutoMattingFromControls);
  $('featherSlider').addEventListener('input', runAutoMattingFromControls);
  $('chkInterior').addEventListener('change', runAutoMattingFromControls);
  $('eraserSizeSlider').addEventListener('input', (e) => {
    $('eraserSizeVal').textContent = e.target.value;
  });

  $('btnServerAiMat').addEventListener('click', () => {
    setMattingTool('ai');
    runServerAiMattingForCurrent();
  });
  $('btnToolAuto').addEventListener('click', () => {
    setMattingTool('auto');
    runAutoMattingFromControls();
  });
  $('btnToolWand').addEventListener('click', () => {
    setMattingTool('wand');
    showToast(t('toastWandHint'), 2200);
  });
  $('btnToolErase').addEventListener('click', () => {
    setMattingTool('erase');
    showToast(t('toastEraseHint'), 2000);
  });
  $('btnMattingUndo').addEventListener('click', () => {
    if (mattingEngine.undo()) syncMattingCanvasPreview();
    else showToast(t('toastNothingUndo'));
  });
  $('btnMattingReset').addEventListener('click', () => {
    mattingEngine.resetOriginal();
    syncMattingCanvasPreview();
  });

  $('itemCategorySelect').addEventListener('change', () => {
    if (state.mattingTool === 'ai' && state.health?.matting?.server_ai_matting && state.queueIndex >= 0) {
      runServerAiMattingForCurrent();
    }
  });

  const canvas = $('mattingCanvas');
  const getNormCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (!mattingEngine.loaded) return;
    const { x, y } = getNormCoords(e);
    if (state.mattingTool === 'wand') {
      mattingEngine.magicWandAt(x, y, Number($('tolSlider').value));
      syncMattingCanvasPreview();
    } else if (state.mattingTool === 'erase') {
      state.isErasing = true;
      canvas.setPointerCapture?.(e.pointerId);
      const radius = Number($('eraserSizeSlider')?.value) || 24;
      mattingEngine.eraseAt(x, y, radius, true);
      syncMattingCanvasPreview();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.isErasing || state.mattingTool !== 'erase') return;
    const { x, y } = getNormCoords(e);
    const radius = Number($('eraserSizeSlider')?.value) || 24;
    mattingEngine.eraseAt(x, y, radius, false);
    syncMattingCanvasPreview();
  });

  const stopErase = () => (state.isErasing = false);
  canvas.addEventListener('pointerup', stopErase);
  canvas.addEventListener('pointercancel', stopErase);

  $('btnSaveItem').addEventListener('click', async () => {
    if (!mattingEngine.loaded) return;
    const btn = $('btnSaveItem');
    const isRecut = Boolean(state.editingExistingItemId);
    btn.disabled = true;
    btn.textContent = isRecut ? t('btnSavingRecut') : t('btnSavingItem');
    try {
      const pngData = mattingEngine.exportCroppedPng(8);
      if (isRecut) {
        const editId = state.editingExistingItemId;
        const updated = await api.updateItem(editId, {
          name: $('itemNameInput').value.trim() || 'Untitled Item',
          category: $('itemCategorySelect').value,
          color_name: state.uploadColor.name,
          color_hex: state.uploadColor.hex,
          seasons: state.uploadSeasons,
          source_url: $('itemLinkInput').value.trim(),
          notes: $('itemNotesInput').value.trim(),
          image_data: pngData,
        });
        const idx = state.items.findIndex((i) => i.id === editId);
        if (idx >= 0) state.items[idx] = updated;
        // Also refresh active layer on fitting stage if worn
        if (stage) {
          stage.getLayers().forEach((l) => {
            if (l.itemId === editId) {
              l.image_url = updated.image_url;
              l.name = updated.name;
              l.color_name = updated.color_name;
              l.color_hex = updated.color_hex;
            }
          });
          stage.render();
        }
        renderAll();
        closeUploadModal();
        showToast(t('toastRecutSaved', itemDisplayName(updated)));
      } else {
        const cur = state.uploadQueue[state.queueIndex];
        const created = await api.createItem({
          name: $('itemNameInput').value.trim() || 'Untitled Item',
          category: $('itemCategorySelect').value,
          color_name: state.uploadColor.name,
          color_hex: state.uploadColor.hex,
          seasons: state.uploadSeasons,
          source_url: $('itemLinkInput').value.trim(),
          notes: $('itemNotesInput').value.trim(),
          image_data: pngData,
          original_image_data: cur?.dataUrl || '',
          is_demo: false,
        });

        state.items.unshift(created);
        renderAll();

        state.uploadQueue.splice(state.queueIndex, 1);
        if (state.uploadQueue.length > 0) {
          const nextIdx = Math.min(state.queueIndex, state.uploadQueue.length - 1);
          await loadQueueItem(nextIdx);
          showToast(t('toastAddedNext', created.name, state.uploadQueue.length));
        } else {
          closeUploadModal();
          showToast(t('toastAddedOne', created.name));
        }
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = state.editingExistingItemId ? t('btnSaveRecut') : t('btnSaveItem');
    }
  });
}

// ==================== ITEM DETAIL MODAL ====================
function openItemDetailModal(item) {
  state.detailItemId = item.id;
  state.detailColor =
    FASHION_COLORS.find((c) => c.name === item.color_name) || FASHION_COLORS[0];
  state.detailSeasons = [...(item.seasons || ['春', '秋'])];

  $('detailPreviewImg').src = item.image_url;
  $('detailNameInput').value = itemDisplayName(item);
  $('detailCategorySelect').value = item.category;
  $('detailLinkInput').value = item.source_url || item.brand || '';
  $('detailNotesInput').value = item.notes || '';

  const pickDetailColor = (c) => {
    state.detailColor = c;
    renderColorPalette('detailColorPalette', c.name, pickDetailColor);
  };
  pickDetailColor(state.detailColor);

  const toggleDetailSeason = (s) => {
    if (state.detailSeasons.includes(s)) {
      if (state.detailSeasons.length > 1) {
        state.detailSeasons = state.detailSeasons.filter((x) => x !== s);
      }
    } else {
      state.detailSeasons.push(s);
    }
    renderSeasonChips('detailSeasonChecks', state.detailSeasons, toggleDetailSeason);
  };
  renderSeasonChips('detailSeasonChecks', state.detailSeasons, toggleDetailSeason);

  $('itemDetailModal').classList.add('open');
}

function bindDetailEvents() {
  const close = () => $('itemDetailModal').classList.remove('open');
  $('btnCloseDetail').addEventListener('click', close);

  $('btnDetailRecut').addEventListener('click', () => {
    const item = state.items.find((i) => i.id === state.detailItemId);
    if (!item) return;
    close();
    openRecutModalForItem(item);
  });

  $('btnDetailTryOn').addEventListener('click', () => {
    const item = state.items.find((i) => i.id === state.detailItemId);
    if (item && !stage.hasItem(item.id)) stage.toggleItem(item);
    close();
    switchView('fitting');
  });

  $('btnDetailSave').addEventListener('click', async () => {
    const id = state.detailItemId;
    if (!id) return;
    const updated = await api.updateItem(id, {
      name: $('detailNameInput').value.trim() || 'Untitled Item',
      category: $('detailCategorySelect').value,
      color_name: state.detailColor.name,
      color_hex: state.detailColor.hex,
      seasons: state.detailSeasons,
      source_url: $('detailLinkInput').value.trim(),
      notes: $('detailNotesInput').value.trim(),
    });
    const idx = state.items.findIndex((i) => i.id === id);
    if (idx >= 0) state.items[idx] = updated;
    renderAll();
    close();
    showToast(t('toastUpdated'));
  });

  $('btnDetailDelete').addEventListener('click', async () => {
    const id = state.detailItemId;
    if (!id || !confirm(t('confirmDeleteItem'))) return;
    await api.deleteItem(id);
    state.items = state.items.filter((i) => i.id !== id);
    renderAll();
    close();
    showToast(t('toastItemDeleted'));
  });
}

// ==================== MODELS & SETTINGS ====================
function renderModelsGrid() {
  if (!state.customModels.length) {
    $('modelsGrid').innerHTML = `<div class="empty-state" style="grid-column: 1 / -1; padding: 20px;">
      <div style="font-size: 26px; margin-bottom: 4px;">🧍‍♀️</div>
      <div>${t('modelsEmpty')}</div>
    </div>`;
    return;
  }

  $('modelsGrid').innerHTML = state.customModels
    .map((m) => {
      const mName = getDisplayText(m.name, m.name_en);
      const sub = m.is_builtin
        ? getDisplayText(m.subtitle, m.subtitle_en) || t('modelBuiltinSub', m.height_cm || 165)
        : t('modelCustomSub', m.height_cm || 165);
      return `
        <div class="model-card${state.activeModelId === m.id ? ' active' : ''}" data-id="${m.id}">
          ${m.is_builtin ? '' : `<button class="model-delete-btn" data-del="${m.id}" title="${t('btnDelete')}">✕</button>`}
          <img src="${m.image_url}" alt="${escapeHtml(mName)}" />
          <div class="model-name">${escapeHtml(mName)}</div>
          <div class="model-sub">${escapeHtml(sub)}</div>
        </div>
      `;
    })
    .join('');

  $('modelsGrid').querySelectorAll('.model-card').forEach((card) => {
    card.addEventListener('click', async (e) => {
      if (e.target.closest('.model-delete-btn')) return;
      const id = card.dataset.id;
      await api.activateModel(id);
      state.activeModelId = id;
      applyActiveModel();
      renderModelsGrid();
      showToast(t('toastModelSwitched'));
    });
  });

  $('modelsGrid').querySelectorAll('.model-delete-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.del;
      if (!confirm(t('confirmDeleteModel'))) return;
      await api.deleteModel(id);
      state.customModels = state.customModels.filter((m) => m.id !== id);
      state.activeModelId = state.customModels[0]?.id || '';
      applyActiveModel();
      renderModelsGrid();
      showToast(t('toastDeleted'));
    });
  });
}

function bindModelAndSettingsEvents() {
  $('btnUploadModel').addEventListener('click', () => {
    const file = $('modelPhotoInput').files?.[0];
    if (!file) return showToast(t('toastChoosePhoto'));
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const created = await api.createModel({
          name: $('modelNameInput').value.trim() || t('modelNameDefault'),
          height_cm: Number($('modelHeightInput').value) || 165,
          image_data: reader.result,
          is_active: true,
        });
        state.customModels.unshift(created);
        state.activeModelId = created.id;
        applyActiveModel();
        renderModelsGrid();
        $('modelPhotoInput').value = '';
        showToast(t('toastModelUploaded'));
      } catch (err) {
        showToast(err.message);
      }
    };
    reader.readAsDataURL(file);
  });

  $('btnSaveSettings').addEventListener('click', async () => {
    try {
      const res = await api.saveSettings({
        tryon_provider: $('tryonProviderSelect').value,
        tryon_api_key: $('tryonApiKeyInput').value.trim(),
        tryon_endpoint: $('tryonEndpointInput').value.trim(),
      });
      if (!api.isDemoMode()) {
        $('tryonStatusBadge').textContent = res.tryon?.configured ? t('tryonStatusReady') : t('tryonStatusUnset');
      }
      $('tryonApiKeyInput').value = '';
      showToast(t('toastSettingsSaved'));
    } catch (err) {
      showToast(err.message);
    }
  });

  $('btnCopyLanUrl').addEventListener('click', async () => {
    const text = $('lanUrlText').textContent;
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('toastCopied'));
    } catch (_) {
      showToast(text);
    }
  });

  $('btnExportBackup').addEventListener('click', async () => {
    const data = await api.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atelier-wardrobe-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('toastExported'));
  });

  $('btnResetDemo')?.addEventListener('click', async () => {
    if (!confirm(t('confirmResetDemo'))) return;
    api.resetDemo();
    stage.clearAll();
    await loadInitialData();
    showToast(t('toastDemoReset'));
  });
}

// ==================== PWA & UTILS ====================
function registerServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', init);
