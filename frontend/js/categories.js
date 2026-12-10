// Garment categories, color palette, and bilingual color harmony analyzer
import { getLang } from './i18n.js';

export const CATEGORIES = [
  { id: 'all', name: '全部挂架', name_en: 'All', icon: '✦', slot: null, shelf: null },
  { id: 'hat', name: '帽子', name_en: 'Hats', icon: '👒', slot: 'hat', shelf: 'shelf-top', x: 0.50, y: 0.085, w: 0.22, z: 70, exclusive: true },
  { id: 'accessory', name: '配饰', name_en: 'Accessories', icon: '📿', slot: 'accessory', shelf: 'shelf-top', x: 0.25, y: 0.16, w: 0.17, z: 66, exclusive: false },
  { id: 'scarf', name: '围巾', name_en: 'Scarves', icon: '🧣', slot: 'scarf', shelf: 'rail-top', x: 0.50, y: 0.20, w: 0.25, z: 58, exclusive: true },
  { id: 'top', name: '上衣', name_en: 'Tops', icon: '👚', slot: 'top', shelf: 'rail-top', x: 0.48, y: 0.34, w: 0.40, z: 32, exclusive: true },
  { id: 'outerwear', name: '外套', name_en: 'Outerwear', icon: '🧥', slot: 'outerwear', shelf: 'rail-top', x: 0.55, y: 0.37, w: 0.46, z: 46, exclusive: true },
  { id: 'dress', name: '连衣裙', name_en: 'Dresses', icon: '👗', slot: 'dress', shelf: 'rail-top', x: 0.48, y: 0.48, w: 0.44, z: 36, exclusive: true },
  { id: 'bottom', name: '下装', name_en: 'Bottoms', icon: '👖', slot: 'bottom', shelf: 'rail-bottom', x: 0.48, y: 0.65, w: 0.38, z: 26, exclusive: true },
  { id: 'bag', name: '包包', name_en: 'Bags', icon: '👜', slot: 'bag', shelf: 'shelf-top', x: 0.81, y: 0.54, w: 0.25, z: 62, exclusive: true },
  { id: 'shoes', name: '鞋子', name_en: 'Shoes', icon: '👟', slot: 'shoes', shelf: 'rack-shoes', x: 0.50, y: 0.89, w: 0.28, z: 20, exclusive: true },
];

export const UPLOAD_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'all');

export function getCategoryMeta(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[4];
}

export function getCategoryLabel(catOrId) {
  const meta = typeof catOrId === 'string' ? getCategoryMeta(catOrId) : catOrId;
  return getLang() === 'en' ? (meta.name_en || meta.name) : meta.name;
}

export const SEASONS = ['春', '夏', '秋', '冬'];

export const OCCASIONS = ['日常通勤', '周末约会', '气质聚会', '休闲出游', '运动健身', '居家松弛'];

export const FASHION_COLORS = [
  { name: '米白', name_en: 'Cream', hex: '#F3EEE6', rgb: [243, 238, 230], group: 'neutral' },
  { name: '纯白', name_en: 'White', hex: '#FFFFFF', rgb: [252, 252, 252], group: 'neutral' },
  { name: '纯黑', name_en: 'Black', hex: '#222120', rgb: [34, 33, 32], group: 'neutral' },
  { name: '浅灰', name_en: 'Light Gray', hex: '#C6C5C2', rgb: [198, 197, 194], group: 'neutral' },
  { name: '深灰', name_en: 'Charcoal', hex: '#595A5E', rgb: [89, 90, 94], group: 'neutral' },
  { name: '燕麦', name_en: 'Oatmeal', hex: '#DFD2C0', rgb: [223, 210, 192], group: 'earth' },
  { name: '卡其', name_en: 'Khaki', hex: '#C7AD8E', rgb: [199, 173, 142], group: 'earth' },
  { name: '驼色', name_en: 'Camel', hex: '#B58963', rgb: [181, 137, 99], group: 'earth' },
  { name: '焦糖棕', name_en: 'Caramel', hex: '#7A4E37', rgb: [122, 78, 55], group: 'earth' },
  { name: '牛仔蓝', name_en: 'Denim Blue', hex: '#4B6B8A', rgb: [75, 107, 138], group: 'cool' },
  { name: '雾霾蓝', name_en: 'Slate Blue', hex: '#8CA6BC', rgb: [140, 166, 188], group: 'cool' },
  { name: '藏青', name_en: 'Navy', hex: '#26354D', rgb: [38, 53, 77], group: 'cool' },
  { name: '香芋紫', name_en: 'Lilac', hex: '#9D83AE', rgb: [157, 131, 174], group: 'cool' },
  { name: '酒红', name_en: 'Burgundy', hex: '#7A2835', rgb: [122, 40, 53], group: 'warm' },
  { name: '樱花粉', name_en: 'Blush Pink', hex: '#E5B9C0', rgb: [229, 185, 192], group: 'warm' },
  { name: '墨绿', name_en: 'Forest Green', hex: '#355245', rgb: [53, 82, 69], group: 'cool' },
  { name: '奶油黄', name_en: 'Butter Yellow', hex: '#EEDCA4', rgb: [238, 220, 164], group: 'warm' },
];

export function getColorLabel(colorName) {
  const found = FASHION_COLORS.find((c) => c.name === colorName || c.name_en === colorName);
  if (!found) return colorName || '';
  return getLang() === 'en' ? found.name_en : found.name;
}

export function matchFashionColor(r, g, b) {
  let best = FASHION_COLORS[0];
  let bestDist = Infinity;
  for (const c of FASHION_COLORS) {
    const dr = r - c.rgb[0];
    const dg = g - c.rgb[1];
    const db = b - c.rgb[2];
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}

export function analyzeColorHarmony(items) {
  const isEn = getLang() === 'en';
  if (!items || items.length === 0) {
    return isEn
      ? { title: 'Ready to Style', desc: 'Click any piece from the closet to see live color harmony feedback' }
      : { title: '等待搭配', desc: '从左侧衣橱点击任意衣物，右侧立即按头→上衣→下装→鞋自动排布' };
  }

  const uniqueColors = [];
  const seen = new Set();
  for (const it of items) {
    if (!seen.has(it.color_name)) {
      seen.add(it.color_name);
      const found = FASHION_COLORS.find((c) => c.name === it.color_name);
      uniqueColors.push({
        name: it.color_name,
        hex: it.color_hex || found?.hex || '#D8CFC4',
        group: found?.group || 'neutral',
      });
    }
  }

  const nonNeutral = uniqueColors.filter((c) => c.group !== 'neutral');
  const groups = new Set(nonNeutral.map((c) => c.group));

  if (uniqueColors.length === 1) {
    return isEn
      ? { title: 'Minimalist Monochrome', desc: 'Unified single-tone palette — sleek and effortless. Try adding a contrast bag.' }
      : { title: '极简同色系', desc: '整身统一色调，高级显瘦且不易出错，可加一只亮色包提亮。' };
  }
  if (nonNeutral.length === 0) {
    return isEn
      ? { title: 'Timeless Neutrals', desc: 'Pure monochrome neutrals — refined, clean, and easy to layer across textures.' }
      : { title: '黑白灰高级感', desc: '纯粹无彩色系，极简利落，任何材质叠穿都显质感。' };
  }
  if (groups.size === 1 && groups.has('earth')) {
    return isEn
      ? { title: 'Warm Earth-Tone Harmony', desc: 'Cream, oatmeal, khaki, and caramel blend naturally for a refined autumn feel.' }
      : { title: '温柔大地美拉德', desc: '米白/燕麦/卡其/咖色自然呼应，氛围感十足。' };
  }
  if (nonNeutral.length <= 2 && uniqueColors.length <= 4) {
    return isEn
      ? { title: 'Rule of Three · Balanced', desc: `${uniqueColors.length} cohesive tones with clear visual hierarchy — clean and wearable.` }
      : { title: '三色黄金法则 · 和谐', desc: `共 ${uniqueColors.length} 个主色，主次分明，视觉清爽耐看。` };
  }
  if (uniqueColors.length > 4) {
    return isEn
      ? { title: 'Rich Color Mix', desc: `${uniqueColors.length} colors detected — consider anchoring with black, white, or cream basics.` }
      : { title: '色彩偏丰富', desc: `当前包含 ${uniqueColors.length} 种颜色，建议用黑/白/灰/米色单品平衡。` };
  }
  return isEn
    ? { title: 'Playful Retro Contrast', desc: 'Warm and cool accents create a memorable focal point — keep accessories neutral.' }
    : { title: '轻复古撞色搭配', desc: '冷暖色碰撞有记忆点，配饰保持基础色系会更和谐。' };
}

export const DEMO_ITEMS = [];
