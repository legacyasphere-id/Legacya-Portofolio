import { motion, useReducedMotion } from 'motion/react'
import { triggerProjectScope } from '../core/identity'
import { SERVICE_OPTIONS } from '../core/inquiry'
import { CRISP_TWEEN, HERO_CLIP_EASE } from '../core/motionStudies'
import { useT } from '../i18n/context'

export function HeroSection() {
  const { t } = useT()
  const prefersReducedMotion = useReducedMotion()

  const needChips = [
    {
      label: t.hero.chips.website,
      serviceCategory: SERVICE_OPTIONS[0].id,
      objective: SERVICE_OPTIONS[0].objectives[0],
    },
    {
      label: t.hero.chips.internalTool,
      serviceCategory: SERVICE_OPTIONS[0].id,
      objective: SERVICE_OPTIONS[0].objectives[1],
    },
    {
      label: t.hero.chips.automation,
      serviceCategory: SERVICE_OPTIONS[0].id,
      objective: SERVICE_OPTIONS[0].objectives[2],
    },
    {
      label: t.hero.chips.visuals,
      serviceCategory: SERVICE_OPTIONS[1].id,
      objective: SERVICE_OPTIONS[1].objectives[0],
    },
  ]

  const lineRevealInitial = prefersReducedMotion
    ? { y: '0%', opacity: 1 }
    : { y: '100%', opacity: 0.001 }

  return (
    <section
      id="hero"
      className="grad-hero relative flex min-h-screen w-full flex-col justify-center overflow-hidden px-5 pb-14 pt-24 sm:pb-16 sm:pt-28 md:px-10 md:pb-20 md:pt-32"
    >
      {/* Editorial reading veil so dark ink and slate copy maintain WCAG AA contrast
          against the continuous background artwork without scroll weight. */}
      <div
        className="hero-veil pointer-events-none absolute inset-0 z-0 w-full"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto my-auto w-full max-w-[1180px] py-4 sm:py-8">
        <div className="w-full max-w-[780px] text-center sm:text-left">
          <h1
            tabIndex={-1}
            className="display mx-auto font-normal leading-[0.99] tracking-[-0.015em] text-text text-[clamp(2.6rem,6.4vw,5.45rem)] focus:outline-none [text-wrap:balance] sm:mx-0"
          >
            <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
              <motion.span
                className="block"
                initial={lineRevealInitial}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.02, ease: HERO_CLIP_EASE }}
              >
                {t.hero.headlineLine1}
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
              <motion.span
                className="block"
                initial={lineRevealInitial}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.06, ease: HERO_CLIP_EASE }}
              >
                {t.hero.headlineLine2}
              </motion.span>
            </span>
            <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <motion.span
                className="block italic text-blue-deep"
                initial={lineRevealInitial}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.1, ease: HERO_CLIP_EASE }}
              >
                {t.hero.headlineLine3Prefix}
                <span className="whitespace-nowrap">{t.hero.headlineLine3NoWrap}</span>
                {t.hero.headlineLine3Suffix}
              </motion.span>
            </span>
          </h1>

          {/* Unboxed editorial lead copy */}
          <motion.p
            className="mx-auto mt-5 max-w-[50ch] text-[17px] leading-[1.6] text-text/90 sm:mx-0 sm:text-[18.5px]"
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.14, ease: HERO_CLIP_EASE }}
          >
            {t.hero.subline}
          </motion.p>

          {/* Inline Editorial Action Row */}
          <motion.div
            className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:justify-start"
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.18, ease: HERO_CLIP_EASE }}
          >
            <button
              type="button"
              onClick={() => triggerProjectScope({})}
              className="btn-primary btn-lg whitespace-nowrap"
            >
              {t.hero.primaryCta}
            </button>
            <a
              href="#work"
              className="btn-secondary btn-lg bg-surface/90 text-center whitespace-nowrap"
            >
              {t.hero.secondaryCta}
            </a>
          </motion.div>

          {/* Hairline-separated "What do you need?" Service Chooser Strip */}
          <motion.div
            className="mt-8 flex flex-col items-center gap-2.5 border-t border-border/90 pt-4 sm:flex-row sm:flex-wrap sm:justify-start"
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.22, ease: HERO_CLIP_EASE }}
          >
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted sm:mr-1.5">
              {t.hero.needPrompt}
            </span>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {needChips.map((chip) => (
                <motion.button
                  key={chip.label}
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                  transition={CRISP_TWEEN}
                  onClick={() =>
                    triggerProjectScope({
                      serviceCategory: chip.serviceCategory,
                      objective: chip.objective,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-surface/90 px-4 py-2 font-mono text-[12px] font-medium text-text transition-colors hover:border-blue-deep hover:bg-blue-deep hover:text-surface cursor-pointer"
                >
                  {chip.label} &rarr;
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
