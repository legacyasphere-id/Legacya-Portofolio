import { triggerProjectScope } from '../core/identity'
import { useT } from '../i18n/context'

export function WhyLegacyaSection() {
  const { t } = useT()

  return (
    <section
      id="why-legacya"
      className="border-t border-border bg-bg/95 px-5 py-12 backdrop-blur-sm md:px-10 md:py-18"
    >
      <div className="mx-auto max-w-[1180px]">
        <div
          className="mb-8 flex flex-col justify-between gap-3 lg:flex-row lg:items-end"
          data-animate
        >
          <div className="max-w-[640px]">
            <p className="eyebrow mb-2.5">{t.whyLegacya.eyebrow}</p>
            <h2 className="display text-[clamp(1.85rem,3.4vw,2.75rem)] leading-[1.08] [text-wrap:balance]">
              {t.whyLegacya.heading}
            </h2>
          </div>
        </div>

        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {t.whyLegacya.differentiators.map((item, i) => (
            <article
              key={item.index}
              className="flex flex-col justify-between bg-surface p-5 sm:p-6"
              data-animate
              data-delay={String(((i % 3) + 1) * 100)}
            >
              <div>
                <div className="mb-2.5 border-b border-border pb-2">
                  <span className="font-mono text-[12px] font-semibold text-blue-deep tabular-nums">
                    {item.index}
                  </span>
                </div>
                <h3 className="text-[1.05rem] font-semibold tracking-[-0.01em] text-text">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>
            </article>
          ))}

          {/* 4th Cell: High-contrast Ink Callout */}
          <div
            className="flex flex-col justify-between bg-[#17181B] p-5 text-white sm:p-6"
            data-animate
            data-delay="300"
          >
            <div>
              <div className="mb-2.5 border-b border-white/15 pb-2">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-blue-accent">
                  {t.whyLegacya.callout.eyebrow}
                </span>
              </div>
              <h3 className="text-[1.1rem] font-semibold tracking-[-0.01em] text-white">
                {t.whyLegacya.callout.heading}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">
                {t.whyLegacya.callout.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerProjectScope({})}
              className="btn-primary mt-4 w-full whitespace-nowrap"
            >
              {t.whyLegacya.callout.cta}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
