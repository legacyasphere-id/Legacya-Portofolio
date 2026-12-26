import { motion } from 'motion/react'
import { useT } from '../i18n/context'
import { projects } from '../data/projects'

/**
 * Verified proof metrics strip rendered inside StudioIntroSection.
 * Uses only factual, verifiable counts from the live codebase and studio SLA.
 */
export function ProofStrip() {
  const { t } = useT()

  const items = [
    { value: String(projects.length), label: t.proofStrip.shippedLabel },
    { value: '4', label: t.proofStrip.certsLabel },
    { value: t.proofStrip.replyValue, label: t.proofStrip.replyLabel },
    { value: 'EN / ID', label: t.proofStrip.bilingualLabel },
  ]

  return (
    <div
      className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4"
      aria-label={t.proofStrip.ariaLabel}
    >
      {items.map((item, idx) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="bg-bg/80 px-5 py-4 sm:px-6 sm:py-5"
        >
          <p className="font-display text-[clamp(1.75rem,3vw,2.35rem)] leading-none text-blue-deep tabular-nums">
            {item.value}
          </p>
          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            {item.label}
          </p>
        </motion.div>
      ))}
    </div>
  )
}
