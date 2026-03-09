/**
 * Hand-picked gradient presets for Ruom covers.
 * Mehrere harmonische Farben pro Verlauf – keine AI-Slop-Farben.
 */
export const RUOM_COVER_GRADIENTS = [
  {
    id: 'sunset',
    name: 'Sunset',
    gradient: 'linear-gradient(135deg, #ff7e5f 0%, #feb47b 35%, #ffd89b 70%, #ffecd2 100%)',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    gradient: 'linear-gradient(135deg, #0f2027 0%, #203a43 40%, #2c5364 70%, #4a90a4 100%)',
  },
  {
    id: 'forest',
    name: 'Forest',
    gradient: 'linear-gradient(135deg, #134e5e 0%, #0d7a4a 35%, #2d8a5e 65%, #56ab2f 100%)',
  },
  {
    id: 'berry',
    name: 'Berry',
    gradient: 'linear-gradient(135deg, #4a00e0 0%, #8e2de2 40%, #c471ed 70%, #f64f59 100%)',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    gradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 35%, #00d2ff 70%, #3a7bd5 100%)',
  },
  {
    id: 'warm',
    name: 'Warm',
    gradient: 'linear-gradient(135deg, #f12711 0%, #f5af19 50%, #ffecd2 100%)',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    gradient: 'linear-gradient(135deg, #0c0c0c 0%, #232526 40%, #414345 70%, #2c3e50 100%)',
  },
  {
    id: 'lavender',
    name: 'Lavender',
    gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 50%, #d299c2 100%)',
  },
  {
    id: 'peach',
    name: 'Peach',
    gradient: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 40%, #ff9a9e 70%, #fecfef 100%)',
  },
  {
    id: 'sage',
    name: 'Sage',
    gradient: 'linear-gradient(135deg, #134e5e 0%, #71b280 45%, #a8e063 80%, #d4e157 100%)',
  },
  {
    id: 'slate',
    name: 'Slate',
    gradient: 'linear-gradient(135deg, #4a5568 0%, #718096 40%, #a0aec0 70%, #e2e8f0 100%)',
  },
  {
    id: 'sand',
    name: 'Sand',
    gradient: 'linear-gradient(135deg, #edf2f7 0%, #e2e8f0 35%, #cbd5e0 60%, #a0aec0 100%)',
  },
  {
    id: 'mist',
    name: 'Mist',
    gradient: 'linear-gradient(135deg, #f7fafc 0%, #edf2f7 40%, #e2e8f0 70%, #cbd5e0 100%)',
  },
]

export function getGradientCss(id) {
  const g = RUOM_COVER_GRADIENTS.find((x) => x.id === id)
  if (!g) return null
  return g.gradient
}
