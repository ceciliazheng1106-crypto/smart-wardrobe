// Built-in privacy-safe real fit model (face cleanly masked out for public portfolio demo)
export const BUILTIN_MANNEQUINS = [
  {
    id: 'builtin:real_masked',
    name: '贴身清爽真人模特',
    name_en: 'Real Fit Model',
    subtitle: '166cm · 真人模特（面部已脱敏）',
    subtitle_en: '166cm · Real Photo (Face Masked)',
    height_cm: 166,
    is_builtin: true,
    image_url: './assets/models/real_model_masked.png',
  },
];

export function getBuiltinMannequin(id) {
  return BUILTIN_MANNEQUINS.find((m) => m.id === id) || BUILTIN_MANNEQUINS[0];
}
