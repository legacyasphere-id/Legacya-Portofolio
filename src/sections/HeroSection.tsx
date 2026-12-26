import { motion } from 'motion/react'
import { triggerProjectScope } from '../core/identity'
import { SERVICE_OPTIONS } from '../core/inquiry'
import { useT } from '../i18n/context'

const HERO_EASE = [0.16, 1, 0.3, 1] as const

export function HeroSection() {
  const { t } = useT()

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

  return (
    <section
      id="hero"
      className="grad-hero relative flex min-h-screen w-full flex-col justify-center overflow-hidden px-5 pb-14 pt-24 sm:pb-16 sm:pt-28 md:px-10 md:pb-20 md:pt-32"
    >
      {/* Editorial reading veil so dark ink and slate copy maintain WCAG AA contrast
          against the continuous background artwork without boxing the copy. */}
      <div
        className="hero-veil pointer-events-none absolute inset-0 z-0 w-full"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto my-auto w-full max-w-[1180px] py-4 sm:py-8">
        <div className="w-full max-w-[780px] text-center sm:text-left">
          <h1
            tabIndex={-1}
            className="display mx-auto font-normal leading-[0.97] tracking-[-0.015em] text-text text-[clamp(2.6rem,6.4vw,5.45rem)] focus:outline-none [text-wrap:balance] sm:mx-0"
          >
            <motion.span
              className="block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05, ease: HERO_EASE }}
            >
              {t.hero.headlineLine1}
            </motion.span>
            <motion.span
              className="block"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: HERO_EASE }}
            >
              {t.hero.headlineLine2}
            </motion.span>
            <motion.span
              className="block italic text-blue-deep"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: HERO_EASE }}
            >
              {t.hero.headlineLine3Prefix}
              <span className="whitespace-nowrap">{t.hero.headlineLine3NoWrap}</span>
              {t.hero.headlineLine3Suffix}
            </motion.span>
          </h1>

          {/* Unboxed editorial lead copy */}
          <motion.p
            className="mx-auto mt-5 max-w-[50ch] text-[17px] leading-[1.6] text-text/90 sm:mx-0 sm:text-[18.5px]"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.34, ease: HERO_EASE }}
          >
            {t.hero.subline}
          </motion.p>

          {/* Inline Editorial Action Row */}
          <motion.div
            className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:justify-start"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.42, ease: HERO_EASE }}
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
              className="btn-secondary btn-lg bg-surface/75 text-center backdrop-blur-sm whitespace-nowrap"
            >
              {t.hero.secondaryCta}
            </a>
          </motion.div>

          {/* Hairline-separated "What do you need?" Service Chooser Strip */}
          <motion.div
            className="mt-8 flex flex-col items-center gap-2.5 border-t border-border/90 pt-4 sm:flex-row sm:flex-wrap sm:justify-start"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.52, ease: HERO_EASE }}
          >
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted sm:mr-1.5">
              {t.hero.needPrompt}
            </span>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              {needChips.map((chip) => (
                <motion.button
                  key={chip.label}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() =>
                    triggerProjectScope({
                      serviceCategory: chip.serviceCategory,
                      objective: chip.objective,
                    })
                  }
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-surface/85 px-4 py-2 font-mono text-[12px] font-medium text-text backdrop-blur-sm transition-colors hover:border-blue-deep hover:bg-blue-deep hover:text-white cursor-pointer"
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
