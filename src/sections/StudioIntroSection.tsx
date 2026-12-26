import { triggerProjectScope } from '../core/identity'
import { useT } from '../i18n/context'
import { ProofStrip } from '../components/ProofStrip'

export function StudioIntroSection() {
  const { t } = useT()

  return (
    <section
      id="about"
      className="scroll-mt-20 border-t border-border bg-surface/90 px-5 py-12 backdrop-blur-sm md:px-10 md:py-18"
    >
      <div className="mx-auto max-w-[1180px]">
        <div
          className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-start lg:gap-14"
          data-animate
        >
          <div>
            <p className="eyebrow mb-2.5">{t.about.eyebrow}</p>
            <h2 className="display text-[clamp(1.9rem,3.5vw,2.9rem)] leading-[1.06] [text-wrap:balance]">
              {t.about.heading}
            </h2>
          </div>

          <div className="lg:border-l lg:border-border lg:pl-10">
            <p className="text-[16.5px] leading-[1.65] text-muted">
              {t.about.body}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => triggerProjectScope({})}
                className="btn-secondary bg-bg/60 hover:border-blue-deep hover:bg-blue-deep hover:text-white whitespace-nowrap"
              >
                {t.about.primaryCta}
              </button>
              <a
                href="#work"
                className="link-sweep whitespace-nowrap"
              >
                {t.about.secondaryCta}
                <span aria-hidden="true">&rarr;</span>
              </a>
            </div>
          </div>
        </div>

        <ProofStrip />
      </div>
    </section>
  )
}
