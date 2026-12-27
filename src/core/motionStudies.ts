export const HERO_CLIP_EASE = [0.16, 1, 0.3, 1] as const

export const SNAPPY_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 40,
}

export const CRISP_TWEEN = {
  duration: 0.14,
  ease: HERO_CLIP_EASE,
}

export const TACTILE_PILL_SPRING = CRISP_TWEEN
