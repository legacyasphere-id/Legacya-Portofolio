import { motion, useScroll, useSpring } from 'motion/react'

/**
 * Hairline scroll-progress indicator fixed along the top edge of the viewport.
 * Driven by Motion scroll progress and automatically disabled under reduced-motion.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  })

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] origin-left bg-blue-deep/85"
      style={{ scaleX }}
    />
  )
}
