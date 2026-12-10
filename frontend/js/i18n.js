// Bilingual i18n dictionary (EN / ZH)
// Defaults to EN in public Static Demo Mode (for international portfolio reviewers),
// and defaults to ZH when running against the local Python backend.

const LANG_KEY = 'atelier_lang_pref';

let currentLang = 'zh';

export function initLanguage(isDemoMode) {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'zh') {
      currentLang = saved;
      return currentLang;
    }
  } catch (_) {}
  const params = new URLSearchParams(location.search);
  const urlLang = params.get('lang');
  if (urlLang === 'en' || urlLang === 'zh') {
    currentLang = urlLang;
    return currentLang;
  }
  currentLang = isDemoMode ? 'en' : 'zh';
  return currentLang;
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'zh';
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch (_) {}
  document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
  return currentLang;
}

export function toggleLang() {
  return setLang(currentLang === 'en' ? 'zh' : 'en');
}

const DICT = {
  zh: {
    pageTitle: 'Cecilia Zheng的衣橱',
    brandTitle: 'Cecilia Zheng的衣橱',
    brandSubtitle: '左柜挂衣一目了然 · 右台自由穿搭排布',
    demoBadge: '在线演示沙盒',
    navFitting: '🚪 衣橱 & 试衣间',
    navWardrobe: '🧺 全部单品',
    navLookbook: '📖 搭配本',
    navModels: '⚙️ 真人照与设置',
    mobFitting: '衣橱试衣',
    mobWardrobe: '单品库',
    mobLookbook: '搭配本',
    mobModels: '设置',
    btnAddItem: '＋ 抠图添新衣',
    closetTitle: '🚪 Cecilia Zheng的衣橱',
    closetSubtitle: (shown, total) => `当前陈列 ${shown} 件 / 总计 ${total} 件 · 点击衣物即可放到右侧试衣间`,
    pickerSearchPh: '搜衣服 / 颜色...',
    seasonAllShort: '四季',
    seasonAllLong: '全部季节',
    colorAll: '全部色系',
    modeFlatlay: '✨ 纯穿搭排布',
    modeModel: '🧍‍♀️ 模特底图',
    btnAlign: '对齐',
    btnAlignTitle: '按头→上衣→下装→鞋重新对齐',
    btnScene: '🖼️ 背景',
    btnSceneTitle: '切换试衣间场景或上传打卡地照片',
    weatherLoading: '正在获取实时当地气温...',
    weatherOffline: '暂未联网 · 可随时自由试穿搭配',
    weatherLocateTitle: '定位当前城市天气',
    btnChangeCity: '换城市',
    weatherCityPh: '输入城市（如：上海、东京、旧金山）...',
    btnApplyCity: '查询',
    weatherNotFound: '未找到该城市，请尝试常见城市名或英文名',
    weatherLocating: '正在定位当前城市...',
    weatherGeoDenied: '未授予位置权限，可点“换城市”手动输入',
    scenePanelTitle: '🖼️ 打卡地场景背景（对照实景搭衣服）',
    btnUploadScene: '📷 上传打卡地照片',
    sceneCustomChip: '📷 自定义打卡照',
    lblSceneBlur: '背景虚化：',
    lblSceneSoften: '柔光淡化：',
    toastSceneUpdated: '已切换试衣间场景背景 ✨',
    toastSceneUploaded: '已将打卡地照片设为试衣间背景 ✨',
    btnRandom: '🎲 灵感',
    btnRandomTitle: '按衣柜现有单品随机搭配',
    btnClear: '清空',
    stageHint: '点击左侧挂着的衣服，自动按头→上衣→下装→鞋排布',
    layerEmptyHint: '点击单品后可拖动四个角缩放大小（手机支持双指捏合缩放），也可旋转或调前后叠穿顺序',
    btnSaveLook: '📸 保存到搭配本',
    btnAiTryOn: '✨ AI 真人上身',
    wardrobeSearchPh: '搜单品名称、品牌、颜色、备注...',
    btnWardrobeAdd: '＋ 批量上传并 AI 抠图',
    wardrobeStatsLeft: (shown, total) => `当前显示 <strong>${shown}</strong> / 共 <strong>${total}</strong> 件衣物`,
    wardrobeStatsRight: '点“上身”直达试衣间，点卡片可改名或改分类',
    wardrobeEmpty: '没有找到符合条件的衣物',
    btnWear: '👗 上身',
    btnEdit: '编辑',
    btnFavTitle: '收藏',
    lookbookTitle: '📖 我的穿搭灵感本 (OOTD)',
    lookbookCount: (n) => `共 ${n} 套搭配`,
    lookbookEmpty: '还没有保存过搭配，去“衣橱 & 试衣间”搭好一套后点“保存到搭配本”吧！',
    lookbookPieces: (n) => `${n} 件单品`,
    btnApplyLook: '穿回试衣间',
    btnDelete: '删除',
    modelsHeading: '🧍‍♀️ 试衣模特与真人照（用于底图 & AI 试穿）',
    modelsSub: '可使用内置真人底图或上传你自己的正面全身照（穿贴身打底/纯色背景最佳）。日常默认使用清爽的“纯穿搭排布”，随时可切换成模特底图或调用 AI 生成真实上身效果。',
    uploadModelHeading: '上传我的全身照',
    modelNamePh: '名称（如：我的正面全身照）',
    modelNameDefault: '我的真人全身照',
    modelHeightPh: '身高cm',
    btnUploadModel: '上传并设为底图',
    modelsEmpty: '暂未上传真人全身照。日常默认使用「纯穿搭排布」，想用真人照底图或 AI 试穿时在下方上传即可。',
    modelBuiltinSub: (cm) => `${cm}cm · 内置模特`,
    modelCustomSub: (cm) => `${cm}cm · 本人真人照`,
    pwaHeading: '📱 手机端访问 & 添加到主屏幕 (PWA)',
    pwaSubLocal: '确保手机和电脑连在同一 Wi-Fi，用手机浏览器打开下方地址，点击“添加到主屏幕”即可像 App 一样使用：',
    pwaSubDemo: '当前运行在公网静态演示沙盒模式（数据仅保存在当前浏览器本地）。支持手机浏览器打开并“添加到主屏幕”体验 PWA：',
    btnCopyUrl: '复制链接',
    mattingEngineLabel: '当前抠图引擎：',
    mattingServerReady: '✅ 本地 AI 服装语义分割 (u2net_cloth_seg + isnet) 已就绪',
    mattingBrowserReady: '✅ 浏览器端智能抠图 + 魔棒 + 橡皮擦已就绪',
    btnResetDemo: '↺ 重置演示衣橱数据',
    tryonHeading: '✨ AI 真人换装接口（可选）',
    tryonSub: '填入 API Key 后，点击“✨ AI 真人上身”即可把你选好的真实衣物自然穿到你的真人全身照上（本地全栈版支持）：',
    tryonStatusReady: '已配置就绪',
    tryonStatusUnset: '未配置（预留）',
    tryonStatusDemo: '演示模式（支持本地部署启用）',
    tryonProviderLabel: '试穿模型服务商',
    tryonProviderNone: '暂不启用（仅使用纯穿搭排布）',
    tryonProviderDash: '阿里云通义万相 · AI 试衣 (DashScope)',
    tryonProviderCustom: '自定义 HTTP 试穿接口 / ComfyUI / Kolors',
    tryonProviderRep: 'Replicate · IDM-VTON',
    tryonKeyLabel: 'API Key / Token',
    tryonKeyPh: '输入 API Key / Token',
    tryonKeySavedPh: (masked) => `已保存 (${masked})，留空保持不变`,
    tryonEndpointLabel: '自定义接口 Endpoint（自定义接口必填）',
    btnSaveSettings: '保存接口配置',
    btnExportBackup: '导出衣柜备份 (JSON)',

    // Closet sections
    secTopShelf: '👒 顶层置物架 · 帽子 / 包包 / 配饰',
    secTopRail: '🧥 上层挂衣杆 · 上衣 / 外套 / 连衣裙 / 围巾',
    secBottomRail: '👖 下层裤裙杆 · 裤子 / 半身裙 / 短裤',
    secShoes: '👟 底层鞋架 · 鞋子',
    itemCountUnit: (n) => `${n} 件`,
    wornBadgeHanger: '✓ 已穿',
    wornBadgeShelf: '✓ 已选',
    editGarmentTitle: '编辑衣物',
    closetEmpty: '这一格衣橱暂时空着，点右上角“＋ 抠图添新衣”挂入新衣服吧',

    // Layer controls
    lcEditing: (name) => `正在微调：${name}`,
    lcRemove: '放回衣橱',
    lcScale: '大小比例：',
    lcRotate: '微调角度：',
    lcUp: '⬆️ 置前',
    lcDown: '⬇️ 置后',
    lcFlip: '↔️ 镜像',
    lcReset: '↺ 复位',

    // Canvas zone guides
    zoneHat: '👒 头饰 / 帽子',
    zoneTop: '👚 上衣 · 外套',
    zoneBag: '👜 包包',
    zoneBottom: '👖 下装 · 半裙',
    zoneShoes: '👟 鞋子',
    resizeTitle: '拖动缩放大小',

    // Upload modal
    uploadModalTitle: '✂️ 添加新衣物 · 智能抠图挂进衣橱',
    dropTitle: '点击选择购物截图 / 实拍图，或直接拖拽多张图片到这里',
    dropSub: '支持浏览器端秒级去背景、魔棒点选、橡皮擦精细微调；本地版额外支持 AI 深度服装分割',
    urlFetchPh: '或者粘贴商品图片的直链地址（本地全栈版支持）...',
    btnFetchUrl: '抓取图片',
    btnAiMat: '🤖 AI 深度抠图',
    btnAutoMat: '✨ 快速去白底',
    btnWand: '🪄 魔棒点选',
    btnErase: '🧽 橡皮擦',
    btnUndo: '↩ 撤销',
    btnResetImg: '恢复原图',
    lblTol: '快速去底容差：',
    lblFeather: '边缘羽化：',
    lblEraserSize: '橡皮擦粗细：',
    lblInterior: '去白底时同时去除内部封闭白区',
    lblItemName: '单品名称 *',
    itemNamePh: '例如：杏色羊绒开衫',
    lblItemCat: '衣柜分类 *',
    lblItemColor: '主色调（已自动识别，可点选微调）',
    lblItemSeason: '适用季节',
    lblItemLink: '品牌 / 购买链接（可选）',
    itemLinkPh: '可粘贴商品链接或品牌名',
    lblItemNotes: '穿搭备注（可选）',
    itemNotesPh: '如：显瘦、偏厚、百搭',
    btnCancel: '取消',
    btnSaveItem: '挂进我的衣橱',
    btnSavingItem: '正在挂入衣橱...',
    recutModalTitle: '✂️ 重新抠图 / 手动擦除',
    btnSaveRecut: '保存新抠图',
    btnSavingRecut: '正在保存抠图...',
    btnDetailRecut: '✂️ 重新抠图 / 手动擦除',
    toastRecutReady: '已进入橡皮擦模式：直接涂抹擦除多余部分，或点「AI 深度抠图」重新分割',
    toastRecutSaved: (n) => `已更新抠图：「${n}」✨`,

    // Save outfit modal
    saveOutfitTitle: '📸 保存这套穿搭到搭配本',
    lblOutfitName: '搭配名称',
    outfitNamePh: '如：周一温柔美拉德通勤',
    lblOutfitOccasion: '适合场合',
    lblOutfitSeason: '季节',
    outfitSeasonDefault: '春秋',
    lblOutfitNotes: '备注',
    outfitNotesPh: '如：18°C 刚好',
    btnConfirmSave: '确认保存',

    // Try-on modal
    tryonModalTitle: '✨ AI 真人虚拟试穿',
    tryonLoading: '正在生成穿搭预览...',
    btnDownloadComposite: '下载高清穿搭板',
    btnGoTryonSettings: '去上传模特照 / 配 API',

    // Detail modal
    detailModalTitle: '🏷️ 编辑衣物信息',
    lblDetailName: '名称',
    lblDetailCat: '分类',
    lblDetailColor: '主色调',
    lblDetailSeason: '适用季节',
    lblDetailLink: '来源链接 / 品牌',
    lblDetailNotes: '备注',
    btnDetailDelete: '删除单品',
    btnDetailTryOn: '放到右侧试衣间',
    btnDetailSave: '保存修改',

    // Toasts & prompts
    toastPutOn: (n) => `已放入试衣间：${n}`,
    toastPutBack: (n) => `已放回衣橱：${n}`,
    toastNeedModel: '请先在「真人照与设置」选择或上传一张模特底图哦',
    toastAligned: '已按头→上衣→下装→鞋自动整齐排布 ✨',
    toastCleared: '已清空试衣间',
    toastEmptyCloset: '衣橱还是空的，先添加几件衣物吧',
    toastRandomDone: '已随机搭配好一套灵感穿搭 ✨',
    toastPickBeforeSave: '请先从左侧衣橱点选衣服再保存哦',
    toastOutfitSaved: '已保存到“搭配本”！',
    toastPickBeforeTryon: '请先从左侧选好衣服再点 AI 真人上身',
    toastLookLoaded: (n) => `已载入搭配：${n}`,
    confirmDeleteOutfit: (n) => `确定删除搭配「${n}」吗？`,
    toastDeleted: '已删除',
    toastAiMatStart: '正在用 AI 服装语义分割精准抠图...',
    toastAiMatDone: 'AI 深度抠图完成 ✨',
    toastDemoAiFallback: '当前为在线演示模式，已自动切换为浏览器端秒级去背景 ✨',
    toastPasteUrl: '请先粘贴图片链接',
    toastFetchingImg: '正在抓取图片...',
    toastWandHint: '魔棒模式：点击画布上残留的背景即可消除',
    toastEraseHint: '橡皮擦模式：在图片上涂抹擦除杂点',
    toastNothingUndo: '没有可撤销的操作',
    toastAddedNext: (n, left) => `已挂入衣橱「${n}」，还剩 ${left} 张`,
    toastAddedOne: (n) => `已挂入衣橱「${n}」！`,
    toastUpdated: '单品信息已更新',
    confirmDeleteItem: '确定从衣橱中删除这件衣物吗？',
    toastItemDeleted: '已删除该单品',
    toastModelSwitched: '已切换当前试衣模特',
    confirmDeleteModel: '确定删除这张模特照吗？',
    toastChoosePhoto: '请先选择一张全身照片',
    toastModelUploaded: '真人全身照已上传！在试衣间切换「模特底图」即可查看',
    toastSettingsSaved: '接口配置已保存',
    toastCopied: '已复制访问链接',
    toastExported: '衣橱数据已导出为 JSON',
    toastDemoReset: '已重置为默认示例衣橱 ✨',
    confirmResetDemo: '确定将演示衣橱重置为初始示例数据吗？',
  },

  en: {
    pageTitle: 'Atelier · Smart Wardrobe & Virtual Fitting Studio',
    brandTitle: 'Atelier · Smart Wardrobe',
    brandSubtitle: 'Walk-in Closet on the Left · Interactive Fitting Studio on the Right',
    demoBadge: 'Interactive Demo',
    navFitting: '🚪 Closet & Studio',
    navWardrobe: '🧺 All Items',
    navLookbook: '📖 Lookbook',
    navModels: '⚙️ Models & Settings',
    mobFitting: 'Studio',
    mobWardrobe: 'Items',
    mobLookbook: 'Looks',
    mobModels: 'Settings',
    btnAddItem: '＋ Add & Cutout',
    closetTitle: '🚪 Walk-in Closet',
    closetSubtitle: (shown, total) => `Showing ${shown} of ${total} items · Click any piece to style on the right`,
    pickerSearchPh: 'Search item or color...',
    seasonAllShort: 'All Seasons',
    seasonAllLong: 'All Seasons',
    colorAll: 'All Colors',
    modeFlatlay: '✨ Flat-Lay',
    modeModel: '🧍‍♀️ Model View',
    btnAlign: 'Align',
    btnAlignTitle: 'Auto-align head → top → bottom → shoes',
    btnScene: '🖼️ Scene',
    btnSceneTitle: 'Switch mood background or upload a photo-spot image',
    weatherLoading: 'Fetching live local temperature...',
    weatherOffline: 'Offline · Studio styling ready',
    weatherLocateTitle: 'Use current location',
    btnChangeCity: 'City',
    weatherCityPh: 'Enter city (e.g., San Francisco, Shanghai, Tokyo)...',
    btnApplyCity: 'Go',
    weatherNotFound: 'City not found — try a major city name',
    weatherLocating: 'Detecting your location...',
    weatherGeoDenied: 'Location unavailable — click "City" to search manually',
    scenePanelTitle: '🖼️ Photo-Spot & Mood Background',
    btnUploadScene: '📷 Upload Spot Photo',
    sceneCustomChip: '📷 Custom Photo',
    lblSceneBlur: 'Blur:',
    lblSceneSoften: 'Soften:',
    toastSceneUpdated: 'Fitting room scene updated ✨',
    toastSceneUploaded: 'Photo-spot background applied ✨',
    btnRandom: '🎲 Shuffle',
    btnRandomTitle: 'Generate a random outfit from your closet',
    btnClear: 'Clear',
    stageHint: 'Click garments in the closet to auto-place them on the fitting board',
    layerEmptyHint: 'Select any item to drag corners to resize (pinch on mobile), rotate, or reorder layers',
    btnSaveLook: '📸 Save to Lookbook',
    btnAiTryOn: '✨ AI Virtual Try-On',
    wardrobeSearchPh: 'Search by name, brand, color, or notes...',
    btnWardrobeAdd: '＋ Batch Upload & Cutout',
    wardrobeStatsLeft: (shown, total) => `Showing <strong>${shown}</strong> of <strong>${total}</strong> wardrobe items`,
    wardrobeStatsRight: 'Click "Try On" to style, or click any card to edit details',
    wardrobeEmpty: 'No garments match your current filters',
    btnWear: '👗 Try On',
    btnEdit: 'Edit',
    btnFavTitle: 'Favorite',
    lookbookTitle: '📖 My Outfit Lookbook (OOTD)',
    lookbookCount: (n) => `${n} saved ${n === 1 ? 'outfit' : 'outfits'}`,
    lookbookEmpty: 'No saved outfits yet. Style a look in the Fitting Studio and click "Save to Lookbook"!',
    lookbookPieces: (n) => `${n} pieces`,
    btnApplyLook: 'Load to Studio',
    btnDelete: 'Delete',
    modelsHeading: '🧍‍♀️ Virtual Models & Full-Body Photos',
    modelsSub: 'Use the built-in real fit model (face masked for privacy) or upload your own full-body photo. Toggle between clean Flat-Lay styling and Model View anytime.',
    uploadModelHeading: 'Upload Your Full-Body Photo',
    modelNamePh: 'Label (e.g., My Front Photo)',
    modelNameDefault: 'My Full-Body Photo',
    modelHeightPh: 'Height cm',
    btnUploadModel: 'Upload & Set Active',
    modelsEmpty: 'No model photos yet. Upload a full-body photo below to enable Model View.',
    modelBuiltinSub: (cm) => `${cm}cm · Built-in Mannequin`,
    modelCustomSub: (cm) => `${cm}cm · Custom Photo`,
    pwaHeading: '📱 Mobile PWA & Deployment Mode',
    pwaSubLocal: 'Connect your phone and computer to the same Wi-Fi, open the link below on mobile, and tap "Add to Home Screen":',
    pwaSubDemo: 'Running in Static Demo Sandbox (all changes stay private in your browser\'s localStorage). Open on mobile and tap "Add to Home Screen" to try the PWA:',
    btnCopyUrl: 'Copy URL',
    mattingEngineLabel: 'Active Cutout Engine:',
    mattingServerReady: '✅ Local AI Garment Segmentation (u2net_cloth_seg + isnet) Ready',
    mattingBrowserReady: '✅ Browser Auto-Cutout + Magic Wand + Eraser Ready',
    btnResetDemo: '↺ Reset Demo Wardrobe',
    tryonHeading: '✨ AI Virtual Try-On Adapter (Optional)',
    tryonSub: 'In self-hosted Python mode, plug in an API key (DashScope, Replicate IDM-VTON, or custom webhook) to generate realistic on-body try-on renders:',
    tryonStatusReady: 'Configured',
    tryonStatusUnset: 'Not Configured',
    tryonStatusDemo: 'Demo Sandbox (Self-Host Ready)',
    tryonProviderLabel: 'Try-On Provider',
    tryonProviderNone: 'Disabled (Use 2D Interactive Studio)',
    tryonProviderDash: 'Alibaba Cloud DashScope · AI Try-On',
    tryonProviderCustom: 'Custom HTTP Endpoint / ComfyUI / Kolors',
    tryonProviderRep: 'Replicate · IDM-VTON',
    tryonKeyLabel: 'API Key / Token',
    tryonKeyPh: 'Enter API Key / Token',
    tryonKeySavedPh: (masked) => `Saved (${masked}) — leave blank to keep`,
    tryonEndpointLabel: 'Custom Endpoint URL (required for Custom)',
    btnSaveSettings: 'Save Settings',
    btnExportBackup: 'Export Wardrobe (JSON)',

    // Closet sections
    secTopShelf: '👒 Top Shelf · Hats / Bags / Accessories',
    secTopRail: '🧥 Upper Rail · Tops / Outerwear / Dresses / Scarves',
    secBottomRail: '👖 Lower Rail · Bottoms / Jeans / Skirts',
    secShoes: '👟 Shoe Rack · Footwear',
    itemCountUnit: (n) => `${n}`,
    wornBadgeHanger: '✓ On',
    wornBadgeShelf: '✓ On',
    editGarmentTitle: 'Edit item',
    closetEmpty: 'This section is empty. Click "＋ Add & Cutout" in the top right to upload garments!',

    // Layer controls
    lcEditing: (name) => `Adjusting: ${name}`,
    lcRemove: 'Remove',
    lcScale: 'Scale:',
    lcRotate: 'Rotation:',
    lcUp: '⬆️ Front',
    lcDown: '⬇️ Back',
    lcFlip: '↔️ Flip',
    lcReset: '↺ Reset',

    // Canvas zone guides
    zoneHat: '👒 Hat / Headwear',
    zoneTop: '👚 Top · Outerwear',
    zoneBag: '👜 Bag',
    zoneBottom: '👖 Bottom · Skirt',
    zoneShoes: '👟 Shoes',
    resizeTitle: 'Drag to resize',

    // Upload modal
    uploadModalTitle: '✂️ Add New Garment · Browser Cutout Studio',
    dropTitle: 'Click to pick product photos or drag & drop multiple images here',
    dropSub: 'Instant browser-side background removal, Magic Wand, Eraser & dominant color detection (plus local AI segmentation when self-hosted)',
    urlFetchPh: 'Or paste a direct image URL (available in local Python backend)...',
    btnFetchUrl: 'Fetch URL',
    btnAiMat: '🤖 AI Cutout',
    btnAutoMat: '✨ Auto Remove BG',
    btnWand: '🪄 Magic Wand',
    btnErase: '🧽 Eraser',
    btnUndo: '↩ Undo',
    btnResetImg: 'Reset Original',
    lblTol: 'BG Tolerance:',
    lblFeather: 'Edge Feather:',
    lblEraserSize: 'Eraser Size:',
    lblInterior: 'Also remove enclosed interior white regions',
    lblItemName: 'Item Name *',
    itemNamePh: 'e.g., Ivory Cashmere Cardigan',
    lblItemCat: 'Category *',
    lblItemColor: 'Dominant Color (auto-detected, click to adjust)',
    lblItemSeason: 'Seasons',
    lblItemLink: 'Brand / Store Link (Optional)',
    itemLinkPh: 'Brand name or product URL',
    lblItemNotes: 'Styling Notes (Optional)',
    itemNotesPh: 'e.g., relaxed fit, great for layering',
    btnCancel: 'Cancel',
    btnSaveItem: 'Add to Closet',
    btnSavingItem: 'Saving...',
    recutModalTitle: '✂️ Re-Cutout & Manual Erase',
    btnSaveRecut: 'Save Updated Cutout',
    btnSavingRecut: 'Saving Cutout...',
    btnDetailRecut: '✂️ Re-Cutout / Manual Erase',
    toastRecutReady: 'Eraser ready: paint over unwanted areas, or use Magic Wand / AI Cutout',
    toastRecutSaved: (n) => `Updated cutout for "${n}" ✨`,

    // Save outfit modal
    saveOutfitTitle: '📸 Save Outfit to Lookbook',
    lblOutfitName: 'Outfit Name',
    outfitNamePh: 'e.g., Autumn Earth-Tone Commute',
    lblOutfitOccasion: 'Occasion',
    lblOutfitSeason: 'Season',
    outfitSeasonDefault: 'Spring/Fall',
    lblOutfitNotes: 'Notes',
    outfitNotesPh: 'e.g., Perfect for 18°C weather',
    btnConfirmSave: 'Save Look',

    // Try-on modal
    tryonModalTitle: '✨ AI Virtual Try-On Preview',
    tryonLoading: 'Rendering outfit composite...',
    btnDownloadComposite: 'Download HD Outfit PNG',
    btnGoTryonSettings: 'Models & API Settings',

    // Detail modal
    detailModalTitle: '🏷️ Edit Garment Details',
    lblDetailName: 'Name',
    lblDetailCat: 'Category',
    lblDetailColor: 'Dominant Color',
    lblDetailSeason: 'Seasons',
    lblDetailLink: 'Brand / Source URL',
    lblDetailNotes: 'Notes',
    btnDetailDelete: 'Delete Item',
    btnDetailTryOn: 'Send to Studio',
    btnDetailSave: 'Save Changes',

    // Toasts & prompts
    toastPutOn: (n) => `Added to studio: ${n}`,
    toastPutBack: (n) => `Returned to closet: ${n}`,
    toastNeedModel: 'Please select or upload a model photo in Models & Settings first',
    toastAligned: 'Auto-aligned garments by body zone ✨',
    toastCleared: 'Fitting studio cleared',
    toastEmptyCloset: 'Your closet is empty — add a few items first!',
    toastRandomDone: 'Styled a fresh random look ✨',
    toastPickBeforeSave: 'Pick at least one garment from the closet first',
    toastOutfitSaved: 'Saved to your Lookbook!',
    toastPickBeforeTryon: 'Select garments from the closet before previewing AI Try-On',
    toastLookLoaded: (n) => `Loaded look: ${n}`,
    confirmDeleteOutfit: (n) => `Delete saved outfit "${n}"?`,
    toastDeleted: 'Deleted',
    toastAiMatStart: 'Running AI garment segmentation...',
    toastAiMatDone: 'AI cutout complete ✨',
    toastDemoAiFallback: 'Demo Sandbox uses instant browser-side Auto-Cutout (local Python mode enables deep AI segmentation) ✨',
    toastPasteUrl: 'Please paste an image URL first',
    toastFetchingImg: 'Fetching image...',
    toastWandHint: 'Magic Wand: click any leftover background patch to remove it',
    toastEraseHint: 'Eraser: paint over stray pixels to erase them',
    toastNothingUndo: 'Nothing to undo',
    toastAddedNext: (n, left) => `Added "${n}" to closet — ${left} remaining`,
    toastAddedOne: (n) => `Added "${n}" to closet!`,
    toastUpdated: 'Garment details updated',
    confirmDeleteItem: 'Remove this garment from your closet?',
    toastItemDeleted: 'Garment deleted',
    toastModelSwitched: 'Active model updated',
    confirmDeleteModel: 'Delete this model photo?',
    toastChoosePhoto: 'Please choose a photo file first',
    toastModelUploaded: 'Model photo uploaded! Switch to Model View in the studio.',
    toastSettingsSaved: 'Settings saved',
    toastCopied: 'URL copied to clipboard',
    toastExported: 'Wardrobe exported as JSON',
    toastDemoReset: 'Demo wardrobe reset to initial showcase ✨',
    confirmResetDemo: 'Reset the demo wardrobe back to the default showcase items?',
  },
};

export function t(key, ...args) {
  const table = DICT[currentLang] || DICT.zh;
  const val = table[key] ?? DICT.zh[key] ?? key;
  return typeof val === 'function' ? val(...args) : val;
}

export function getDisplayText(zhText, enText) {
  if (currentLang === 'en' && enText) return enText;
  return zhText || enText || '';
}

export const SEASON_LABELS = {
  '春': { zh: '春', zhLong: '春季', en: 'Spring' },
  '夏': { zh: '夏', zhLong: '夏季', en: 'Summer' },
  '秋': { zh: '秋', zhLong: '秋季', en: 'Fall' },
  '冬': { zh: '冬', zhLong: '冬季', en: 'Winter' },
};

export function formatSeason(s, long = false) {
  const m = SEASON_LABELS[s];
  if (!m) return s;
  if (currentLang === 'en') return m.en;
  return long ? m.zhLong : m.zh;
}

export const OCCASION_MAP = {
  '日常通勤': { zh: '日常通勤', en: 'Daily Commute' },
  '周末约会': { zh: '周末约会', en: 'Weekend Date' },
  '气质聚会': { zh: '气质聚会', en: 'Evening Social' },
  '休闲出游': { zh: '休闲出游', en: 'Casual Outing' },
  '运动健身': { zh: '运动健身', en: 'Active & Athleisure' },
  '居家松弛': { zh: '居家松弛', en: 'Lounge & Cozy' },
};

export function formatOccasion(o) {
  const m = OCCASION_MAP[o];
  if (!m) return o;
  return currentLang === 'en' ? m.en : m.zh;
}


// Exact English fashion names for all 60 real wardrobe garments + smart fallback translator
export const GARMENT_NAME_EN = {
  'lululemon soft裤子': 'Lululemon Softstreme Pants',
  '黑色蝙蝠袖毛衣': 'Black Batwing Knit Sweater',
  '黑色短裙': 'Black Mini Skirt',
  '黑色修身羽绒服厚款': 'Black Fitted Heavy Down Jacket',
  '银灰美津浓复古运动鞋': 'Silver-Gray Mizuno Retro Sneakers',
  '费尔岛毛衣': 'Fair Isle Knit Sweater',
  '深蓝原牛七分直筒牛仔裤': 'Raw Indigo Cropped Straight Jeans',
  '薄纱短袖': 'Blush Sheer Mesh Tee',
  '蓝色背心': 'Slate Blue Knit Tank',
  '菲奥娜白色毛领羽绒服': 'White Fur-Collar Down Puffer',
  '卡其厚底勃肯拖鞋': 'Khaki Platform Birkenstock Clogs',
  '老钱西装裤': 'Charcoal Tailored Trousers',
  '紫色爆款针织长袖': 'Lilac Ribbed Long-Sleeve Knit',
  '紫色健身裤': 'Lilac Sculpt Leggings',
  '紫色健身短袖': 'Lilac Activewear Tee',
  '粉色真丝衬衫': 'Blush Silk Button-Down Shirt',
  '白色裤子': 'White Straight-Leg Pants',
  '白色蛋糕裙': 'White Tiered Ruffle Skirt',
  '杏白色针织百褶长裙': 'Ivory Pleated Knit Midi Skirt',
  '杏白色坑条针织毛衣': 'Ivory Ribbed Knit Sweater',
  '白色半身裙': 'White A-Line Skirt',
  '白珠光排骨羽绒服': 'Pearl-White Quilted Down Jacket',
  '米白色圆领基础针织毛衣': 'Cream Crewneck Knit Sweater',
  '球服V领短袖': 'Vintage V-Neck Jersey Tee',
  '气质珍珠项链': 'Minimalist Pearl Necklace',
  '牛仔裤': 'Classic Blue Straight Jeans',
  '牛仔短裤': 'Classic Denim Shorts',
  '灰色格纹短裙': 'Gray Plaid Mini Skirt',
  '灰色卫裙子': 'Heather Gray Sweatshirt Skirt',
  '泡芙羽绒背心': 'Black Puffer Down Vest',
  '毛绒厚款卫裤': 'Khaki Fleece-Lined Sweatpants',
  '毛呢长裙': 'Navy Wool Midi Skirt',
  '楠涛厚开衫外套': 'Charcoal Heavy Knit Cardigan',
  '麻色格纹腰带连衣裙': 'Oatmeal Plaid Belted Dress',
  '黑色腰带无袖连衣裙': 'Black Belted Sleeveless Dress',
  '斜跨皮质小包': 'Charcoal Leather Crossbody Bag',
  '帽子': 'Light Gray Baseball Cap',
  '大象灰小包（可手提，斜跨，单肩背）': 'Taupe Convertible Mini Bag',
  '咖色格纹短裙': 'Brown Plaid Mini Skirt',
  '咖色吊带': 'Espresso Camisole Top',
  '白棕包': 'Two-Tone Ivory & Brown Bag',
  '白色手提包': 'Cream Structured Handbag',
  '修身防晒衣健身衣': 'Oatmeal Fitted UV Active Jacket',
  '深灰针织毛绒短裤': 'Charcoal Fuzzy Knit Shorts',
  '亨利长袖白色': 'White Henley Long-Sleeve Top',
  '亨利打底衣': 'Cream Henley Base Layer',
  '亚麻长袖（高领版）': 'Oatmeal Linen Turtleneck Top',
  '亚麻毛绒长袖（小高领）': 'Oatmeal Mock-Neck Knit Top',
  '上衣黑色荷叶短袖': 'Black Ruffle-Sleeve Tee',
  '黑色三道杠阿迪球鞋': 'Black Adidas Three-Stripe Sneakers',
  '黑色紧身运动短裤': 'Black Fitted Biker Shorts',
  '上衣罩衫': 'Oatmeal Sheer Cover-Up Top',
  '上衣毛领灰色羽绒服（夹羽绒款）': 'Gray Fur-Collar Light Puffer',
  'skims巧克力色吊带': 'SKIMS Espresso Cami Tank',
  'scuba白灰色': 'Lululemon Scuba Half-Zip Hoodie',
  '藏青色 Longchamp 托特包': 'Navy Longchamp Le Pliage Tote',
  '粉色红勾 Nike 麂皮板鞋': 'Blush Suede Nike Sneakers',
  '黑色细带坡跟凉拖': 'Black Strappy Wedge Sandals',
  'Hotmarzz 黑色厚底人字拖': 'Hotmarzz Black Platform Flip-Flops',
  '白色圆领运动短袖': 'White Crewneck Active Tee',
};

const FALLBACK_TOKENS = [
  ['米白色', 'Cream'], ['杏白色', 'Ivory'], ['米白', 'Cream'], ['纯白', 'White'], ['白色', 'White'],
  ['黑色', 'Black'], ['深灰', 'Charcoal'], ['浅灰', 'Light Gray'], ['灰色', 'Gray'],
  ['藏青色', 'Navy'], ['藏青', 'Navy'], ['深蓝', 'Dark Blue'], ['蓝色', 'Blue'],
  ['紫色', 'Lilac'], ['粉色', 'Blush Pink'], ['咖色', 'Brown'], ['棕色', 'Brown'],
  ['卡其色', 'Khaki'], ['卡其', 'Khaki'], ['燕麦色', 'Oatmeal'], ['燕麦', 'Oatmeal'], ['麻色', 'Oatmeal'],
  ['羽绒服', 'Down Jacket'], ['羽绒背心', 'Puffer Vest'], ['西装裤', 'Tailored Trousers'],
  ['牛仔裤', 'Jeans'], ['牛仔短裤', 'Denim Shorts'], ['运动短裤', 'Biker Shorts'],
  ['连衣裙', 'Dress'], ['半身裙', 'Midi Skirt'], ['短裙', 'Mini Skirt'], ['长裙', 'Maxi Skirt'],
  ['卫裤', 'Sweatpants'], ['裤子', 'Pants'], ['短裤', 'Shorts'],
  ['针织毛衣', 'Knit Sweater'], ['毛衣', 'Sweater'], ['开衫', 'Cardigan'], ['外套', 'Jacket'],
  ['真丝衬衫', 'Silk Shirt'], ['衬衫', 'Shirt'], ['短袖', 'Tee'], ['长袖', 'Long-Sleeve Top'],
  ['吊带', 'Camisole'], ['背心', 'Tank'], ['托特包', 'Tote Bag'], ['手提包', 'Handbag'],
  ['小包', 'Mini Bag'], ['运动鞋', 'Sneakers'], ['板鞋', 'Sneakers'], ['球鞋', 'Sneakers'],
  ['拖鞋', 'Clogs'], ['凉拖', 'Sandals'], ['项链', 'Necklace'], ['帽子', 'Cap'], ['围巾', 'Scarf'],
  ['格纹', 'Plaid'], ['百褶', 'Pleated'], ['直筒', 'Straight'], ['高领', 'Turtleneck'], ['修身', 'Fitted'],
];

export function translateGarmentName(zhName, explicitEn = '') {
  if (currentLang !== 'en') return zhName || explicitEn || '';
  if (explicitEn) return explicitEn;
  const trimmed = String(zhName || '').trim();
  if (!trimmed) return '';
  if (GARMENT_NAME_EN[trimmed]) return GARMENT_NAME_EN[trimmed];
  if (!/[\u4e00-\u9fff]/.test(trimmed)) return trimmed;
  const found = [];
  let rest = trimmed;
  for (const [cn, en] of FALLBACK_TOKENS) {
    if (rest.includes(cn)) {
      if (!found.includes(en)) found.push(en);
      rest = rest.replaceAll(cn, ' ');
    }
  }
  const latin = rest.match(/[A-Za-z0-9]+/g) || [];
  const combined = [...latin, ...found];
  return combined.length ? combined.join(' ') : trimmed;
}


export function translateOutfitName(name) {
  const s = String(name || '').trim();
  if (!s || currentLang !== 'en') return s;
  let out = s
    .replace(/(\d+)\s*月\s*(\d+)\s*日\s*/g, '$1/$2 ')
    .replace(/([0-9\-~]+)\s*[℃°C]+\s*左右的\s*/gi, '~$1°C ')
    .replace(/([0-9\-~]+)\s*[℃°C]+\s*的\s*/gi, '$1°C ')
    .replace(/℃/g, '°C')
    .replace(/左右的/g, '~')
    .replace(/今日穿搭|今日灵感搭配/g, 'Daily OOTD')
    .replace(/未命名搭配/g, 'Untitled Outfit')
    .replace(/的\s*OOTD/gi, ' OOTD')
    .replace(/穿搭|搭配/g, 'Look')
    .replace(/\s+/g, ' ')
    .trim();
  return out;
}

export function formatSeasonRange(seasonText) {
  const s = String(seasonText || '').trim();
  if (!s || currentLang !== 'en') return s;
  const exact = {
    '春秋': 'Spring/Fall',
    '春夏': 'Spring/Summer',
    '秋冬': 'Fall/Winter',
    '夏秋': 'Summer/Fall',
    '冬春': 'Winter/Spring',
    '四季': 'All Seasons',
    '全年': 'All Seasons',
    '春': 'Spring',
    '夏': 'Summer',
    '秋': 'Fall',
    '冬': 'Winter',
    '春季': 'Spring',
    '夏季': 'Summer',
    '秋季': 'Fall',
    '冬季': 'Winter',
  };
  if (exact[s]) return exact[s];
  return s
    .replace(/春/g, 'Spring')
    .replace(/夏/g, 'Summer')
    .replace(/秋/g, 'Fall')
    .replace(/冬/g, 'Winter');
}
