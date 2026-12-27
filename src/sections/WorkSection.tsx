import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { getProjects } from '../data/projects'
import { getCreativeWorkItems } from '../data/creativeWork'
import { getPostReadyWorkItems } from '../data/postReadyWork'
import { getMotionWorkItems, resolveMotionQuery } from '../data/motionWork'
import type { MotionWorkItem, ProjectFocusArea } from '../types/project'
import { triggerProjectScope } from '../core/identity'
import { HERO_CLIP_EASE, SNAPPY_SPRING } from '../core/motionStudies'
import { navigate, useRoute } from '../core/router'
import { useT } from '../i18n/context'
import { CurveShowcaseCard } from '../components/CurveShowcaseCard'
import { Link } from '../components/Link'
import { CreativeWorkSection } from './CreativeWorkSection'

/**
 * Home page digital showcase order: BrightPath | Allure | Legacya POS.
 * InventoryOS stays fully available on /work.
 * TODO(yoga): Confirm whether Legacya POS should keep "Legacya Restaurant & Kitchen System"
 * or adopt a shorter label ("POS UI" was shorthand in the brief and is not confirmed).
 */
const HOME_SYSTEM_IDS = ['brightpath-dental', 'ai-cv-screening', 'legacya-pos'] as const

/**
 * Text-free raw visual studies for the home showcase.
 * artisan-burger-campaign is intentionally omitted here because burger-campaign.webp
 * has baked-in ad copy at the top; it remains available on /work.
 */
const HOME_RAW_VISUAL_IDS = [
  'hanasui-cosmetic-campaign',
  'late-cold-brew-campaign',
] as const

/**
 * Home page preview section (`#work`):
 * Renders the 5-line `CurveShowcaseCard` and a "See all work" button.
 * Clicking an active system, raw visual, or film opens `/work` with that item selected;
 * clicking an active post-ready concept opens an uncropped full-size preview dialog.
 */
export function WorkSection() {
  const { lang, t } = useT()
  const allProjects = getProjects(lang)
  const homeProjects = HOME_SYSTEM_IDS.map((id) =>
    allProjects.find((p) => p.id === id),
  ).filter((p): p is (typeof allProjects)[number] => Boolean(p))

  const creativeItems = getCreativeWorkItems(lang)
  const rawVisualItems = HOME_RAW_VISUAL_IDS.map((id) =>
    creativeItems.find((item) => item.id === id),
  ).filter((item): item is (typeof creativeItems)[number] => Boolean(item))
  const postReadyItems = getPostReadyWorkItems(lang)
  const filmItems = creativeItems.filter(
    (item) => item.category === 'Cinematic Video & Visual Production',
  )
  const motionItems = getMotionWorkItems(lang)

  const [activeId, setActiveId] = useState(homeProjects[0]?.id ?? 'brightpath-dental')
  const [selectedPostReadyId, setSelectedPostReadyId] = useState<string | null>(null)

  const active = homeProjects.find((p) => p.id === activeId) ?? homeProjects[0]
  const selectedPostReady =
    postReadyItems.find((item) => item.id === selectedPostReadyId) ?? null

  useEffect(() => {
    const onSelectProject = (e: Event) => {
      const custom = e as CustomEvent<string>
      if (custom.detail && homeProjects.some((p) => p.id === custom.detail)) {
        setActiveId(custom.detail)
      }
    }
    window.addEventListener('legacya:select-project', onSelectProject)
    return () => window.removeEventListener('legacya:select-project', onSelectProject)
  }, [homeProjects])

  useEffect(() => {
    if (!selectedPostReadyId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPostReadyId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedPostReadyId])

  return (
    <section
      id="work"
      className="scroll-mt-20 border-t border-border bg-surface/90 px-5 py-10 md:px-10 md:py-16"
    >
      <div className="mx-auto max-w-[1180px]">
        <CurveShowcaseCard
          layout="home"
          projects={homeProjects}
          activeProjectId={active.id}
          onSelectProject={setActiveId}
          onInspectActiveProject={(projectId) => {
            navigate(`/work?project=${encodeURIComponent(projectId)}`)
          }}
          creativeItems={creativeItems}
          rawVisualItems={rawVisualItems}
          postReadyItems={postReadyItems}
          onOpenPostReadyItem={setSelectedPostReadyId}
          filmItems={filmItems}
          onOpenCreativeItem={(itemId) => {
            navigate(`/work?creative=${encodeURIComponent(itemId)}`)
          }}
          motionItems={motionItems}
          onOpenMotionItem={(motionId) => {
            navigate(`/work?motion=${encodeURIComponent(motionId)}#motion-work`)
          }}
          copy={{
            ...t.showcase,
            conceptBadge: t.creativeWork.conceptBadge,
            motionPreparingBadge: t.motionWork.preparingBadge,
            motionMountLabel: t.motionWork.mountLabel,
            requestMotionCta: t.motionWork.requestMotionCta,
          }}
        />

        <div className="flex justify-center">
          <Link
            to="/work"
            className="btn-primary rounded-full px-7 py-3 text-[14.5px] whitespace-nowrap"
          >
            {t.showcase.seeAllWork}
          </Link>
        </div>
      </div>

      {selectedPostReady && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedPostReady.brand} ${t.creativeWork.modalAriaSuffix}`}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md md:p-10"
          onClick={() => setSelectedPostReadyId(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-text text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/65">
                  {t.creativeWork.conceptBadge}
                </p>
                <h3 className="mt-0.5 text-[1.15rem] font-semibold text-white">
                  {selectedPostReady.brand}
                </h3>
                <p className="text-[13px] text-white/75">{selectedPostReady.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPostReadyId(null)}
                className="min-h-[44px] shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/20 cursor-pointer"
              >
                {t.creativeWork.closeEsc} &times;
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="flex items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black p-2 sm:p-4">
                <img
                  src={selectedPostReady.image}
                  alt={selectedPostReady.alt}
                  className="max-h-[66vh] w-auto rounded-lg object-contain"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
              <span className="font-mono text-[11.5px] text-white/65">
                {`${t.showcase.homeLines.postReady.eyebrow.replace(/^\d+\s*·\s*/, '')} · ${t.showcase.homeLines.postReady.heading}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  const brand = selectedPostReady.brand
                  setSelectedPostReadyId(null)
                  triggerProjectScope({
                    serviceCategory: 'advertising-assets',
                    projectReference: brand,
                  })
                }}
                className="btn-primary px-5 py-2 text-[13px] whitespace-nowrap"
              >
                {t.creativeWork.requestSimilar}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function MotionStudyModal({
  item,
  onClose,
}: {
  item: MotionWorkItem
  onClose: () => void
}) {
  const { t } = useT()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} ${t.motionWork.modalAriaSuffix}`}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md md:p-10"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121620] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-mono text-[11px] text-white/70">
              {t.services.pillars['motion-animation'].title} · {item.format}
            </p>
            <h3 className="mt-0.5 text-[1.2rem] font-semibold text-white">
              {item.title}
            </h3>
            <p className="mt-0.5 text-[13px] text-white/75">{item.subtitle}</p>
            {item.engagement === 'concept' && (
              <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/55">
                {t.creativeWork.conceptBadge}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] shrink-0 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/20 cursor-pointer"
          >
            {t.motionWork.closeEsc} &times;
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          {(item.sourceUrl || item.posterImage) && (
            <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0B0D12]">
              {item.sourceUrl ? (
                <div className="flex max-h-[540px] w-full items-center justify-center p-4">
                  <video
                    src={item.sourceUrl}
                    poster={item.posterImage}
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="max-h-[500px] w-auto rounded-lg object-contain shadow-2xl"
                  />
                </div>
              ) : (
                <div className="flex max-h-[540px] w-full items-center justify-center p-4">
                  <img
                    src={item.posterImage}
                    alt={item.title}
                    className="max-h-[500px] w-auto rounded-lg object-contain shadow-2xl"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-blue-accent">
                {t.motionWork.deliverablesHeading}
              </p>
              <ul className="mt-3 space-y-2 text-[13.5px] leading-snug text-white/85">
                {item.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-accent" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-blue-accent">
                {t.motionWork.notesHeading}
              </p>
              <p className="mt-3 text-[13.5px] leading-relaxed text-white/85">
                {item.notes}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
          <span className="font-mono text-[11.5px] text-white/65">
            {item.format}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose()
              triggerProjectScope({
                serviceCategory: 'motion-animation',
                projectReference: item.title,
              })
            }}
            className="btn-primary px-5 py-2 text-[13px] whitespace-nowrap"
          >
            {t.motionWork.requestSimilar}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Dedicated `/work` page:
 * Holds the page header (`Selected work`), `CurveShowcaseCard`, `#work-panel`
 * detail panel + lightbox modal, `#creative-work` tabs + card grid + modal,
 * and the closing inquiry callout.
 */
export function WorkPage() {
  const { lang, t } = useT()
  const { search } = useRoute()
  const projects = getProjects(lang)
  const creativeItems = getCreativeWorkItems(lang)
  const motionItems = getMotionWorkItems(lang)

  const initialProjectParam = new URLSearchParams(search).get('project')
  const initialCreativeParam = new URLSearchParams(search).get('creative') ?? undefined
  const initialMotionParam = new URLSearchParams(search).get('motion') ?? undefined

  const [activeId, setActiveId] = useState(() => {
    if (initialProjectParam && projects.some((p) => p.id === initialProjectParam)) {
      return initialProjectParam
    }
    return projects[0]?.id ?? 'inventory-os'
  })
  const [focusFilter, setFocusFilter] = useState<'all' | ProjectFocusArea>('all')
  const [detailTab, setDetailTab] = useState<'overview' | 'deliverables'>('overview')
  const [screenshotIdx, setScreenshotIdx] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [selectedMotionId, setSelectedMotionId] = useState<string | null>(
    () => resolveMotionQuery(search, motionItems).selectedMotionId,
  )

  const filteredProjects =
    focusFilter === 'all'
      ? projects
      : projects.filter((p) => p.focusArea === focusFilter)
  const active =
    filteredProjects.find((p) => p.id === activeId) ??
    filteredProjects[0] ??
    projects[0]
  const currentScreenshot = active.screenshots[screenshotIdx] ?? active.screenshots[0]
  const selectedMotion =
    motionItems.find((item) => item.id === selectedMotionId) ?? null

  const filterOptions: { id: 'all' | ProjectFocusArea; label: string }[] = [
    { id: 'all', label: t.work.filters.all },
    { id: 'commerce', label: t.work.filters.commerce },
    { id: 'operations', label: t.work.filters.operations },
    { id: 'ai-tools', label: t.work.filters['ai-tools'] },
  ]

  useEffect(() => {
    const projectParam = new URLSearchParams(search).get('project')
    if (projectParam && projects.some((p) => p.id === projectParam)) {
      setActiveId(projectParam)
    }
    if (new URLSearchParams(search).has('motion')) {
      setSelectedMotionId(resolveMotionQuery(search, motionItems).selectedMotionId)
    }
  }, [search, motionItems])

  useEffect(() => {
    setScreenshotIdx(0)
  }, [activeId])

  useEffect(() => {
    const onSelectProject = (e: Event) => {
      const custom = e as CustomEvent<string>
      if (custom.detail && projects.some((p) => p.id === custom.detail)) {
        setActiveId(custom.detail)
      }
    }
    window.addEventListener('legacya:select-project', onSelectProject)
    return () => window.removeEventListener('legacya:select-project', onSelectProject)
  }, [projects])

  useEffect(() => {
    const onOpenMotionItem = (e: Event) => {
      const custom = e as CustomEvent<string>
      if (custom.detail && motionItems.some((m) => m.id === custom.detail)) {
        setSelectedMotionId(custom.detail)
      }
    }
    window.addEventListener('legacya:open-motion-item', onOpenMotionItem)
    return () => window.removeEventListener('legacya:open-motion-item', onOpenMotionItem)
  }, [motionItems])

  useEffect(() => {
    if (!selectedMotionId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedMotionId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedMotionId])

  useEffect(() => {
    if (!lightboxOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false)
      if (e.key === 'ArrowRight') {
        setScreenshotIdx((prev) => (prev + 1) % active.screenshots.length)
      }
      if (e.key === 'ArrowLeft') {
        setScreenshotIdx(
          (prev) => (prev - 1 + active.screenshots.length) % active.screenshots.length,
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen, active.screenshots.length])

  return (
    <>
      <section
        id="work"
        className="scroll-mt-20 border-t border-border bg-surface/75 px-5 pb-10 pt-24 sm:pt-28 md:px-10 md:pb-16 md:pt-32"
      >
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-8 max-w-[680px]" data-animate>
            <Link
              to="/#process"
              className="group mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-blue-deep/25 bg-surface px-4 py-2 text-[13.5px] font-medium text-text shadow-2xs transition-colors hover:border-blue-deep/50 hover:bg-raised/60 hover:text-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep whitespace-nowrap"
            >
              <ArrowLeft
                className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>{t.workPage.backToHome}</span>
            </Link>
            <p className="eyebrow mb-2.5">{t.workPage.eyebrow}</p>
            <h1
              tabIndex={-1}
              className="display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1.05] text-text focus:outline-none [text-wrap:balance]"
            >
              {t.workPage.heading}
            </h1>
            <p className="mt-3 text-[16.5px] leading-relaxed text-muted">
              {t.workPage.subline}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t.work.filterAria}
            className="mb-6 flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((opt) => {
              const isSelected = focusFilter === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setFocusFilter(opt.id)
                    const nextList =
                      opt.id === 'all'
                        ? projects
                        : projects.filter((p) => p.focusArea === opt.id)
                    if (nextList.length > 0 && !nextList.some((p) => p.id === activeId)) {
                      setActiveId(nextList[0].id)
                    }
                  }}
                  className={`relative min-h-[40px] rounded-full border px-4 py-1.5 font-mono text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-blue-deep text-surface'
                      : 'border-border bg-surface text-text hover:border-blue-deep/50'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="work-filter-pill"
                      className="absolute inset-0 -z-0 rounded-full bg-blue-deep"
                      transition={SNAPPY_SPRING}
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              )
            })}
          </div>

          <CurveShowcaseCard
            projects={filteredProjects}
            activeProjectId={active.id}
            onSelectProject={setActiveId}
            onInspectActiveProject={() => {
              document
                .getElementById('work-panel')
                ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }}
            creativeItems={creativeItems}
            initialCreativeId={initialCreativeParam}
            onOpenCreativeItem={(itemId) => {
              window.dispatchEvent(
                new CustomEvent('legacya:open-creative-item', {
                  detail: itemId,
                }),
              )
            }}
            motionItems={motionItems}
            initialMotionId={initialMotionParam}
            onOpenMotionItem={(motionId) => {
              if (motionItems.some((m) => m.id === motionId)) {
                setSelectedMotionId(motionId)
              }
            }}
            copy={{
              ...t.showcase,
              conceptBadge: t.creativeWork.conceptBadge,
              motionPreparingBadge: t.motionWork.preparingBadge,
              motionMountLabel: t.motionWork.mountLabel,
              requestMotionCta: t.motionWork.requestMotionCta,
            }}
          />

          {/* Active Project Card: Image + Title + One Line + Actions */}
          <article
            id="work-panel"
            aria-label={active.name}
            className="card scroll-mt-24 relative z-0 overflow-hidden lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-center"
            data-animate
          >
          {/* Left Column: Screenshot + Thumbnails */}
          <div className="border-b border-border bg-raised/60 p-4 sm:p-5 lg:border-b-0 lg:border-r">
            <div
              onClick={() => setLightboxOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setLightboxOpen(true)
                }
              }}
              aria-label={`${t.work.expandPreviewPrefix} ${currentScreenshot?.alt ?? active.name} ${t.work.expandPreviewSuffix}`}
              className="group relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
            >
              {currentScreenshot ? (
                <img
                  src={currentScreenshot.src}
                  alt={currentScreenshot.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-raised p-6 text-center">
                  <span className="display text-2xl text-muted">{active.name}</span>
                </div>
              )}
              <span className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-black/75 px-2.5 py-1 font-mono text-[10.5px] font-medium text-white backdrop-blur-sm">
                {t.work.viewDetailsBadge}
              </span>
            </div>

            {active.screenshots.length > 1 && (
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {active.screenshots.map((shot, idx) => {
                  const isSelected = idx === screenshotIdx
                  return (
                    <button
                      key={shot.src}
                      type="button"
                      onClick={() => setScreenshotIdx(idx)}
                      aria-label={`${t.work.viewScreenPrefix} ${idx + 1}: ${shot.alt}`}
                      className={`group relative aspect-[16/10] overflow-hidden rounded-lg border transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'border-blue-deep ring-2 ring-blue-deep/25'
                          : 'border-border opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={shot.src}
                        alt={shot.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                      />
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right Column: Badge + Title + One Line + Actions */}
          <div className="flex flex-col justify-between p-4 sm:p-6">
            <div>
              <p className="font-mono text-[11px] font-medium text-blue-deep">
                {active.workClassification}
              </p>

              <h3 className="mt-1.5 text-[clamp(1.4rem,2.4vw,1.9rem)] font-semibold tracking-[-0.02em] text-text">
                {active.name}
              </h3>

              <p className="mt-1.5 text-[15px] leading-snug text-muted">
                {active.tagline}.
              </p>

              {active.buildNotes && (
                <p className="mt-1.5 font-mono text-[11px] text-dim">
                  {active.buildNotes}
                </p>
              )}

              {/* Interactive Overview / Deliverables Toggle */}
              <div
                role="tablist"
                aria-label={`${active.name} details`}
                className="mt-4 flex items-center gap-1 rounded-full border border-border bg-bg/70 p-1 w-fit"
              >
                {(['overview', 'deliverables'] as const).map((tabKey) => {
                  const isTabActive = detailTab === tabKey
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => setDetailTab(tabKey)}
                      className={`relative min-h-[36px] rounded-full px-3.5 py-1.5 font-mono text-[11.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep cursor-pointer whitespace-nowrap ${
                        isTabActive ? 'text-surface' : 'text-muted hover:text-text'
                      }`}
                    >
                      {isTabActive && (
                        <motion.span
                          layoutId="work-detail-tab"
                          className="absolute inset-0 rounded-full bg-blue-deep"
                          transition={SNAPPY_SPRING}
                        />
                      )}
                      <span className="relative z-10">{t.work.detailTabs[tabKey]}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 min-h-[88px]">
                <AnimatePresence mode="wait">
                  {detailTab === 'overview' ? (
                    <motion.p
                      key={`${active.id}-overview`}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.12, ease: HERO_CLIP_EASE }}
                      className="text-[13.5px] leading-relaxed text-muted"
                    >
                      {active.caseStudy.solution}
                    </motion.p>
                  ) : (
                    <motion.ul
                      key={`${active.id}-deliverables`}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.12, ease: HERO_CLIP_EASE }}
                      className="space-y-1.5 text-[13px] leading-snug text-text"
                    >
                      {active.deliverables.slice(0, 3).map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-deep" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
              {active.links.live && (
                <a
                  className="link-sweep mr-2 whitespace-nowrap"
                  href={active.links.live}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.work.tryLiveDemo}
                  <span aria-hidden="true">&rarr;</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="btn-secondary px-4 py-2 text-[13.5px] whitespace-nowrap"
              >
                {t.work.viewDetails}
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerProjectScope({
                    serviceCategory: active.category,
                    projectReference: active.name,
                  })
                }
                className="btn-primary px-4 py-2 text-[13.5px] whitespace-nowrap"
              >
                {t.work.requestSimilar}
              </button>
            </div>
          </div>
        </article>
      </div>

      {/* Fullscreen Case Study & Lightbox Modal */}
      {lightboxOpen && currentScreenshot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${active.name} ${t.work.modalAriaSuffix}`}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md md:p-10"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121316] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="font-mono text-[11px] text-white/65">
                  {active.industry} · {active.workClassification}
                </p>
                <h3 className="text-[1.15rem] font-semibold text-white">
                  {active.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="min-h-[44px] rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/20 cursor-pointer"
              >
                {t.work.closeEsc} &times;
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">
              <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black p-3">
                <img
                  src={currentScreenshot.src}
                  alt={currentScreenshot.alt}
                  referrerPolicy="no-referrer"
                  className="max-h-[54vh] w-auto rounded-lg object-contain"
                />
                <div className="mt-3 flex w-full flex-wrap items-center justify-between gap-3 px-2">
                  <p className="text-[12.5px] text-white/80">{currentScreenshot.alt}</p>
                  {active.screenshots.length > 1 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setScreenshotIdx(
                            (prev) =>
                              (prev - 1 + active.screenshots.length) % active.screenshots.length,
                          )
                        }
                        className="min-h-[44px] inline-flex items-center rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-white hover:bg-white/15 whitespace-nowrap cursor-pointer"
                      >
                        &larr; {t.work.previous}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setScreenshotIdx((prev) => (prev + 1) % active.screenshots.length)
                        }
                        className="min-h-[44px] inline-flex items-center rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-white hover:bg-white/15 whitespace-nowrap cursor-pointer"
                      >
                        {t.work.next} &rarr;
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-blue-accent">
                    {t.work.businessChallenge}
                  </p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/80">
                    {active.caseStudy.challenge}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-blue-accent">
                    {t.work.whatIBuilt}
                  </p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/80">
                    {active.caseStudy.solution}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-blue-accent">
                  {t.work.deliverables}
                </p>
                <ul className="mt-2.5 grid gap-2 sm:grid-cols-2 text-[13px] text-white/85">
                  {active.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
              {active.links.live && (
                <a
                  href={active.links.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[12px] text-blue-accent hover:underline"
                >
                  {t.work.openLiveDemo} <ArrowUpRight className="inline h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false)
                  triggerProjectScope({
                    serviceCategory: active.category,
                    projectReference: active.name,
                  })
                }}
                className="btn-primary px-4 py-2 text-[13px] whitespace-nowrap"
              >
                {t.work.requestSimilar}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedMotion && (
        <MotionStudyModal
          item={selectedMotion}
          onClose={() => setSelectedMotionId(null)}
        />
      )}
      </section>

      <CreativeWorkSection />

      <section className="border-t border-border bg-surface/85 px-5 py-14 md:px-10 md:py-20">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center justify-center gap-5 text-center">
          <p className="display text-[clamp(1.75rem,3vw,2.45rem)] leading-[1.12] text-text">
            {t.workPage.closingLine}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-3.5">
            <Link
              to="/#process"
              className="group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-blue-deep/25 bg-surface px-4 py-2.5 text-[13.5px] font-medium text-text transition-colors duration-200 hover:border-blue-deep/50 hover:bg-raised/60 hover:text-blue-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-deep sm:px-5 sm:py-3 sm:text-[14px] whitespace-nowrap"
            >
              <ArrowLeft
                className="h-4 w-4 shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>{t.workPage.backToHome}</span>
            </Link>
            <Link
              to="/#contact"
              className="btn-primary px-5 py-3 text-[13.5px] sm:px-7 sm:text-[14.5px] whitespace-nowrap"
            >
              {t.workPage.closingCta}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
