// Real photographic photo-spot backgrounds for the Fitting Studio
// Plus support for uploading any custom destination photo

export const BUILTIN_SCENES = [
  {
    id: 'studio',
    name: '极简摄影棚',
    name_en: 'Studio',
    icon: '🤍',
    image_url: '',
  },
  {
    id: 'cafe',
    name: '温馨咖啡店',
    name_en: 'Warm Café',
    icon: '☕',
    image_url: './assets/scenes/cafe.jpg',
  },
  {
    id: 'seaside',
    name: '海边蓝天',
    name_en: 'Seaside',
    icon: '🌊',
    image_url: './assets/scenes/seaside.jpg',
  },
  {
    id: 'park',
    name: '公园绿地',
    name_en: 'Green Park',
    icon: '🌿',
    image_url: './assets/scenes/park.jpg',
  },
  {
    id: 'city',
    name: '城市街景',
    name_en: 'City Street',
    icon: '🏙️',
    image_url: './assets/scenes/city.jpg',
  },
  {
    id: 'manor',
    name: '古堡庄园',
    name_en: 'Manor Estate',
    icon: '🏰',
    image_url: './assets/scenes/manor.jpg',
  },
  {
    id: 'heritage',
    name: '中式古建筑',
    name_en: 'Classic Courtyard',
    icon: '🏯',
    image_url: './assets/scenes/heritage.jpg',
  },
];

export function getBuiltinScene(id) {
  return BUILTIN_SCENES.find((s) => s.id === id) || BUILTIN_SCENES[0];
}
