import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  SERVICE_OPTIONS,
  getObjectivesForService,
  resolveServiceLabel,
  validateInquiryInput,
  composeInquiryBrief,
} from './inquiry.ts'
import {
  stripBasePath,
  resolveRoute,
  withBasePath,
} from './router.ts'
import { en } from '../i18n/en.ts'
import { id } from '../i18n/id.ts'
import { SHOW_MOTION_WORK, SHOW_PRICING } from './identity.ts'
import { getPostReadyWorkItems, POST_READY_ENTRIES } from '../data/postReadyWork.ts'
import { getMotionWorkItems, resolveMotionQuery } from '../data/motionWork.ts'
import {
  INQUIRY_DRAFT_STORAGE_KEY,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  buildLeadPayload,
  clearInquiryDraft,
  loadInquiryDraft,
  saveInquiryDraft,
  submitLeadCapture,
} from './leadCapture.ts'
import handler, { handleInquiryRequest } from '../../api/inquiries.ts'

test('SERVICE_OPTIONS includes all four core studio capabilities in exact order plus combined engagement', () => {
  const labels = SERVICE_OPTIONS.map((s) => s.label)
  assert.deepEqual(labels, [
    'Digital Experiences & Business Systems',
    'Advertising & Campaign Assets',
    'Motion Animation',
    'Cinematic Video & Visual Production',
    'Combined Brand, Creative & Digital Engagement',
  ])
  assert.equal(SERVICE_OPTIONS.length, 5)
})

test('getObjectivesForService returns tailored objectives for each service category', () => {
  const adObjectives = getObjectivesForService('Advertising & Campaign Assets')
  assert.ok(adObjectives.length >= 3)
  assert.ok(adObjectives.some((o) => o.toLowerCase().includes('campaign')))

  const videoObjectives = getObjectivesForService('cinematic-video')
  assert.ok(videoObjectives.length >= 3)
  assert.ok(videoObjectives.some((o) => o.toLowerCase().includes('cinematic')))

  const motionObjectives = getObjectivesForService('motion-animation')
  assert.ok(motionObjectives.length >= 3)
  assert.ok(motionObjectives.some((o) => o.toLowerCase().includes('motion') || o.toLowerCase().includes('animate')))

  const digitalObjectives = getObjectivesForService('Digital Experiences & Business Systems')
  assert.ok(digitalObjectives.length >= 3)
  assert.ok(digitalObjectives.some((o) => o.toLowerCase().includes('website')))
})

test('resolveServiceLabel normalizes IDs and short labels to canonical service titles', () => {
  assert.equal(resolveServiceLabel('advertising-assets'), 'Advertising & Campaign Assets')
  assert.equal(resolveServiceLabel('cinematic-video'), 'Cinematic Video & Visual Production')
  assert.equal(resolveServiceLabel('motion-animation'), 'Motion Animation')
  assert.equal(resolveServiceLabel('motion-animation', 'id'), 'Animasi Motion')
  assert.equal(resolveServiceLabel('digital-systems'), 'Digital Experiences & Business Systems')
  assert.equal(resolveServiceLabel('unknown-id'), 'Digital Experiences & Business Systems')
})

test('stripBasePath, resolveRoute, and withBasePath handle root and /Legacya-Portofolio/ base paths', () => {
  // Root base `/`
  assert.equal(stripBasePath('/', '/'), '/')
  assert.equal(stripBasePath('/work', '/'), '/work')
  assert.equal(stripBasePath('/work/', '/'), '/work')
  assert.equal(resolveRoute('/', '/'), '/')
  assert.equal(resolveRoute('/work', '/'), '/work')
  assert.equal(resolveRoute('/unknown-page', '/'), '/')

  // GitHub Pages base `/Legacya-Portofolio/`
  assert.equal(stripBasePath('/Legacya-Portofolio/', '/Legacya-Portofolio/'), '/')
  assert.equal(stripBasePath('/Legacya-Portofolio', '/Legacya-Portofolio/'), '/')
  assert.equal(stripBasePath('/Legacya-Portofolio/work', '/Legacya-Portofolio/'), '/work')
  assert.equal(stripBasePath('/Legacya-Portofolio/work/', '/Legacya-Portofolio/'), '/work')
  assert.equal(resolveRoute('/Legacya-Portofolio/', '/Legacya-Portofolio/'), '/')
  assert.equal(resolveRoute('/Legacya-Portofolio/work', '/Legacya-Portofolio/'), '/work')
  assert.equal(resolveRoute('/Legacya-Portofolio/missing', '/Legacya-Portofolio/'), '/')

  // withBasePath formatting
  assert.equal(withBasePath('/work', '/'), '/work')
  assert.equal(withBasePath('/#about', '/'), '/#about')
  assert.equal(withBasePath('/work', '/Legacya-Portofolio/'), '/Legacya-Portofolio/work')
  assert.equal(withBasePath('/#about', '/Legacya-Portofolio/'), '/Legacya-Portofolio/#about')
})

test('validateInquiryInput enforces name and valid email or phone/WhatsApp format', () => {
  assert.equal(validateInquiryInput({ name: '   ', contactInfo: 'budi@company.com' }).valid, false)
  assert.equal(validateInquiryInput({ name: 'Budi', contactInfo: '' }).valid, false)
  assert.equal(validateInquiryInput({ name: 'Budi', contactInfo: 'invalid-contact' }).valid, false)

  assert.equal(validateInquiryInput({ name: 'Budi Santoso', contactInfo: 'budi@company.co.id' }).valid, true)
  assert.equal(validateInquiryInput({ name: 'Budi Santoso', contactInfo: '+62 812-3456-7890' }).valid, true)
})

test('composeInquiryBrief generates a clean customer-ready project inquiry summary', () => {
  const brief = composeInquiryBrief({
    serviceCategory: 'Advertising & Campaign Assets',
    objective: 'Develop visual concepts and campaign imagery for an upcoming product launch',
    timeline: 'Within 30 Days',
    referenceWork: 'Radiant Repair Serum: Multi-Format Advertising Suite',
    name: 'Nadia Putri',
    company: 'Atelier Botanica',
    contactInfo: 'nadia@atelierbotanica.com',
    notes: 'Launching 3 new products next month and need campaign imagery plus social ad visuals.',
  })

  assert.ok(brief.includes('Nadia Putri'))
  assert.ok(brief.includes('Atelier Botanica'))
  assert.ok(brief.includes('Advertising & Campaign Assets'))
  assert.ok(brief.includes('Radiant Repair Serum: Multi-Format Advertising Suite'))
  assert.ok(brief.includes('Launching 3 new products next month'))
})

test('composeInquiryBrief and validateInquiryInput support Indonesian language (id)', () => {
  const invalidRes = validateInquiryInput({ name: '', contactInfo: '' }, 'id')
  assert.equal(invalidRes.valid, false)
  assert.ok(invalidRes.error?.includes('namamu'))

  const briefId = composeInquiryBrief(
    {
      serviceCategory: resolveServiceLabel('digital-systems', 'id'),
      objective: getObjectivesForService('digital-systems', 'id')[0],
      timeline: 'Dalam 30 Hari',
      name: 'Budi Santoso',
      company: 'Nusantara Retail',
      contactInfo: '+62 812-3456-7890',
      notes: 'Ingin membuat sistem stok gudang terpadu.',
    },
    'id',
  )

  assert.ok(briefId.includes('Halo Yoga (Legacya Sphere),'))
  assert.ok(briefId.includes('Layanan yang Diminati: Pengalaman Digital & Sistem Bisnis'))
  assert.ok(briefId.includes('Tujuan Utama: Meluncurkan atau memperbarui website perusahaan'))
  assert.ok(briefId.includes('Target Waktu: Dalam 30 Hari'))
})

test('en and id dictionaries have identical keys and no empty strings', () => {
  function verifyNode(enNode: unknown, idNode: unknown, keyPath: string) {
    assert.equal(typeof enNode, typeof idNode, `Type mismatch at ${keyPath}`)

    if (typeof enNode === 'string') {
      assert.equal(typeof idNode, 'string', `Expected string at ${keyPath}`)
      assert.ok(
        (enNode as string).trim().length > 0,
        `Empty English string at ${keyPath}`,
      )
      assert.ok(
        (idNode as string).trim().length > 0,
        `Empty Indonesian string at ${keyPath}`,
      )
      return
    }

    if (Array.isArray(enNode)) {
      assert.ok(Array.isArray(idNode), `Expected array at ${keyPath}`)
      assert.equal(
        enNode.length,
        (idNode as unknown[]).length,
        `Array length mismatch at ${keyPath}`,
      )
      for (let i = 0; i < enNode.length; i++) {
        verifyNode(enNode[i], (idNode as unknown[])[i], `${keyPath}[${i}]`)
      }
      return
    }

    if (enNode && typeof enNode === 'object') {
      const enKeys = Object.keys(enNode as Record<string, unknown>).sort()
      const idKeys = Object.keys(idNode as Record<string, unknown>).sort()
      assert.deepEqual(enKeys, idKeys, `Key mismatch at ${keyPath}`)
      for (const k of enKeys) {
        verifyNode(
          (enNode as Record<string, unknown>)[k],
          (idNode as Record<string, unknown>)[k],
          keyPath ? `${keyPath}.${k}` : k,
        )
      }
    }
  }

  verifyNode(en, id, '')
})

test('All customer-facing sections and portfolio data contain zero developer jargon and zero em-dashes', () => {
  const bannedTerms = [
    'postgresql',
    'prisma',
    'supabase',
    'row-level security',
    'jwt',
    'rag assistant',
    'pgvector',
    'next.js 15',
    'tanstack query',
    'websocket',
    'ci/cd',
    'edge functions',
    '829 kb',
    'recharts',
    '—',
    '&mdash;',
  ]

  const filesToAudit = [
    'index.html',
    'src/App.tsx',
    'src/i18n/en.ts',
    'src/i18n/id.ts',
    'src/core/identity.ts',
    'src/core/inquiry.ts',
    'src/core/leadCapture.ts',
    'src/core/router.ts',
    'api/inquiries.ts',
    'src/data/projects.ts',
    'src/data/creativeWork.ts',
    'src/data/postReadyWork.ts',
    'src/data/motionWork.ts',
    'src/sections/HeroSection.tsx',
    'src/sections/StudioIntroSection.tsx',
    'src/sections/SolutionsSection.tsx',
    'src/sections/WorkSection.tsx',
    'src/sections/CreativeWorkSection.tsx',
    'src/sections/ProcessSection.tsx',
    'src/sections/WhyLegacyaSection.tsx',
    'src/sections/FounderSection.tsx',
    'src/sections/CTASection.tsx',
    'src/components/Link.tsx',
    'src/components/SiteNav.tsx',
    'src/components/SectionGuide.tsx',
    'src/components/CurveShowcaseCard.tsx',
    'src/components/Footer.tsx',
  ]

  for (const relPath of filesToAudit) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8').toLowerCase()
    for (const term of bannedTerms) {
      assert.equal(
        content.includes(term),
        false,
        `File ${relPath} should not contain "${term}"`,
      )
    }
  }
})

test('post-ready concept entries stay one-entry bilingual and resolve to WebP assets', () => {
  const enItems = getPostReadyWorkItems('en')
  const idItems = getPostReadyWorkItems('id')
  assert.equal(enItems.length, POST_READY_ENTRIES.length)
  assert.equal(idItems.length, POST_READY_ENTRIES.length)
  assert.deepEqual(
    enItems.map((item) => item.id),
    ['halyard-coastal', 'lanai-motion', 'marea-watch', 'vela'],
  )

  for (let i = 0; i < enItems.length; i++) {
    assert.equal(enItems[i].id, idItems[i].id)
    assert.equal(enItems[i].brand, idItems[i].brand)
    assert.equal(enItems[i].engagement, 'concept')
    assert.equal(idItems[i].engagement, 'concept')
    assert.ok(enItems[i].title.trim().length > 0)
    assert.ok(idItems[i].title.trim().length > 0)
    assert.ok(enItems[i].alt.trim().length > 0)
    assert.ok(idItems[i].alt.trim().length > 0)
    assert.ok(enItems[i].image.endsWith('.webp'))
  }
})

test('buildLeadPayload validates required fields, clamps lengths, strips control chars, and flags honeypot', () => {
  // Missing name or invalid contact fails
  const missingName = buildLeadPayload({
    name: '   ',
    contactInfo: 'budi@company.co.id',
    serviceCategory: 'Digital Experiences & Business Systems',
    objective: 'Launch or modernize a company website & digital customer experience',
    timeline: 'Within 30 Days',
  })
  assert.equal(missingName.valid, false)
  assert.equal(missingName.honeypot, false)
  assert.equal(missingName.payload, null)

  const badContact = buildLeadPayload({
    name: 'Budi Santoso',
    contactInfo: 'not-an-email',
    serviceCategory: 'Digital Experiences & Business Systems',
    objective: 'Launch or modernize a company website & digital customer experience',
    timeline: 'Within 30 Days',
  })
  assert.equal(badContact.valid, false)
  assert.equal(badContact.honeypot, false)

  const missingScope = buildLeadPayload({
    name: 'Budi Santoso',
    contactInfo: 'budi@company.co.id',
    serviceCategory: '',
    objective: '',
    timeline: '',
  })
  assert.equal(missingScope.valid, false)

  // Honeypot field triggers silent rejection
  const botAttempt = buildLeadPayload({
    name: 'Spam Bot',
    contactInfo: 'bot@spam.example',
    serviceCategory: 'Motion Animation',
    objective: 'Create motion graphics or animated sequences for a product launch',
    timeline: 'Within 30 Days',
    website: 'https://spam-link.example',
  })
  assert.equal(botAttempt.valid, false)
  assert.equal(botAttempt.honeypot, true)
  assert.equal(botAttempt.payload, null)

  // Long inputs get clamped and control chars stripped
  const longName = `Budi\u0000${'a'.repeat(MAX_NAME_LENGTH + 50)}`
  const longNotes = `Line 1\nLine 2\u0007${'x'.repeat(MAX_NOTES_LENGTH + 200)}`
  const valid = buildLeadPayload({
    name: longName,
    company: '  Nusantara   Retail  ',
    contactInfo: '  +62 812-3456-7890  ',
    serviceCategory: 'motion-animation',
    objective: 'Create motion graphics or animated sequences for a product launch',
    timeline: 'Within 30 Days',
    referenceWork: '  Hanasui Lip Cream  ',
    notes: longNotes,
    channel: 'whatsapp',
    lang: 'en',
    website: '   ',
  })

  assert.equal(valid.valid, true)
  assert.equal(valid.honeypot, false)
  assert.ok(valid.payload)
  assert.equal(valid.payload.name.length, MAX_NAME_LENGTH)
  assert.equal(valid.payload.name.includes('\u0000'), false)
  assert.equal(valid.payload.company, 'Nusantara Retail')
  assert.equal(valid.payload.serviceCategory, 'Motion Animation')
  assert.equal(valid.payload.referenceWork, 'Hanasui Lip Cream')
  assert.equal(valid.payload.notes.length, MAX_NOTES_LENGTH)
  assert.equal(valid.payload.notes.includes('\u0007'), false)
  assert.ok(valid.payload.notes.startsWith('Line 1\nLine 2'))
  assert.equal(valid.payload.website, '')
})

test('inquiry draft storage helpers persist, restore, and clear legacya-inquiry-draft safely', () => {
  const store = new Map<string, string>()
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => {
      store.set(key, val)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }

  assert.equal(INQUIRY_DRAFT_STORAGE_KEY, 'legacya-inquiry-draft')
  assert.equal(loadInquiryDraft(mockStorage), null)

  saveInquiryDraft(
    {
      serviceId: 'motion-animation',
      objectiveIdx: 1,
      timelineIdx: 2,
      referenceWork: 'Demo Reference',
      name: 'Nadia Putri',
      company: 'Atelier',
      contactInfo: 'nadia@atelier.co.id',
      notes: 'Need product launch loop',
    },
    mockStorage,
  )

  const loaded = loadInquiryDraft(mockStorage)
  assert.ok(loaded)
  assert.equal(loaded.serviceId, 'motion-animation')
  assert.equal(loaded.objectiveIdx, 1)
  assert.equal(loaded.timelineIdx, 2)
  assert.equal(loaded.name, 'Nadia Putri')
  assert.equal(loaded.contactInfo, 'nadia@atelier.co.id')

  clearInquiryDraft(mockStorage)
  assert.equal(loadInquiryDraft(mockStorage), null)
})

test('submitLeadCapture fires non-blocking POST and never throws when offline or on static hosts', async () => {
  const built = buildLeadPayload({
    name: 'Nadia Putri',
    contactInfo: 'nadia@atelier.co.id',
    serviceCategory: 'Advertising & Campaign Assets',
    objective: 'Develop visual concepts and campaign imagery for an upcoming product launch',
    timeline: 'Within 30 Days',
  })
  assert.ok(built.payload)

  // Static GitHub Pages host with no custom endpoint skips cleanly without throwing
  let called = 0
  const skipped = await submitLeadCapture(built.payload, {
    hostname: 'legacyasphere-id.github.io',
    endpoint: '',
    fetchImpl: async () => {
      called++
      return new Response(null, { status: 202 })
    },
  })
  assert.equal(skipped.ok, false)
  assert.equal(called, 0)

  // Network offline error resolves cleanly without throwing
  const offline = await submitLeadCapture(built.payload, {
    endpoint: '/api/inquiries',
    fetchImpl: async () => {
      throw new Error('Network offline')
    },
  })
  assert.equal(offline.ok, false)
  assert.equal(offline.status, null)

  // Successful POST uses keepalive and JSON content type
  let capturedUrl = ''
  let capturedInit: RequestInit | undefined
  const okRes = await submitLeadCapture(built.payload, {
    hostname: 'legacyasphere-id.github.io',
    endpoint: 'https://legacya-portofolio.vercel.app/api/inquiries',
    fetchImpl: async (input, init) => {
      capturedUrl = String(input)
      capturedInit = init
      return new Response(JSON.stringify({ ok: true }), { status: 202 })
    },
  })
  assert.equal(okRes.ok, true)
  assert.equal(okRes.status, 202)
  assert.equal(capturedUrl, 'https://legacya-portofolio.vercel.app/api/inquiries')
  assert.equal(capturedInit?.method, 'POST')
  assert.equal(capturedInit?.keepalive, true)
})

test('api/inquiries handler enforces POST/CORS, rejects honeypot and invalid payloads, returns 202 when unconfigured, and dispatches webhook/REST when configured', async () => {
  // OPTIONS preflight
  const preflight = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'OPTIONS',
    }),
    { env: {} },
  )
  assert.equal(preflight.status, 204)
  assert.ok(preflight.headers.get('Access-Control-Allow-Methods')?.includes('POST'))

  // GET rejected with 405
  const getRes = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'GET',
    }),
    { env: {} },
  )
  assert.equal(getRes.status, 405)

  // Honeypot rejected with 400 and zero downstream fetch calls
  let downstreamCalls = 0
  const honeypotRes = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot',
        contactInfo: 'bot@example.com',
        serviceCategory: 'Motion Animation',
        objective: 'Create motion graphics',
        timeline: 'Within 30 Days',
        website: 'http://spam.invalid',
      }),
    }),
    {
      env: { INQUIRY_WEBHOOK_URL: 'https://hooks.example.com/inquiries' },
      fetchImpl: async () => {
        downstreamCalls++
        return new Response('ok', { status: 200 })
      },
    },
  )
  assert.equal(honeypotRes.status, 400)
  assert.equal(downstreamCalls, 0)

  // Invalid payload rejected with 400
  const invalidRes = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Budi',
        contactInfo: 'bad-email',
        serviceCategory: 'Motion Animation',
        objective: 'Create motion graphics',
        timeline: 'Within 30 Days',
      }),
    }),
    { env: {} },
  )
  assert.equal(invalidRes.status, 400)

  // Valid payload when unconfigured returns 202 Accepted cleanly
  const validBody = {
    name: 'Budi Santoso',
    company: 'Nusantara Retail',
    contactInfo: 'budi@nusantara.co.id',
    serviceCategory: 'Digital Experiences & Business Systems',
    objective: 'Replace manual spreadsheets with a connected internal business system',
    timeline: 'Within 30 Days',
    notes: 'Looking for warehouse stock tracking.',
    channel: 'whatsapp',
    lang: 'en',
    website: '',
  }

  const unconfiguredRes = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    }),
    { env: {} },
  )
  assert.equal(unconfiguredRes.status, 202)
  const unconfiguredJson = (await unconfiguredRes.json()) as { ok: boolean }
  assert.equal(unconfiguredJson.ok, true)

  // Configured webhook + REST database endpoint dispatches both with mocked fetch
  const dispatchedUrls: string[] = []
  const configuredRes = await handleInquiryRequest(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    }),
    {
      env: {
        INQUIRY_WEBHOOK_URL: 'https://hooks.example.com/lead',
        INQUIRY_DATABASE_URL: 'https://db.example.com',
        INQUIRY_DATABASE_ANON_KEY: 'test-anon-key',
      },
      fetchImpl: async (input) => {
        dispatchedUrls.push(String(input))
        return new Response(null, { status: 201 })
      },
    },
  )
  assert.equal(configuredRes.status, 201)
  assert.deepEqual(dispatchedUrls.sort(), [
    'https://db.example.com/rest/v1/inquiries',
    'https://hooks.example.com/lead',
  ])

  // Default export also handles standard Web Request directly
  const defaultRes = await handler(
    new Request('https://legacya-portofolio.vercel.app/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validBody),
    }),
  )
  assert.ok(defaultRes instanceof Response)
  assert.equal(defaultRes.status, 202)

  // Ensure api/inquiries.ts has zero relative runtime imports to ../src/*
  // because Vite src files use explicit .ts/.tsx extensions that fail in Vercel Node ESM
  const apiSource = fs.readFileSync(path.resolve(process.cwd(), 'api/inquiries.ts'), 'utf-8')
  assert.equal(/from\s+['"]\.\.?\//.test(apiSource), false)
})

test('vercel.json excludes /api/* from SPA index.html rewrite while preserving /work and SPA paths', () => {
  const vercelRaw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf-8')
  const vercelConfig = JSON.parse(vercelRaw) as {
    rewrites: { source: string; destination: string }[]
  }
  assert.equal(vercelConfig.rewrites.length, 1)
  assert.equal(
    vercelConfig.rewrites[0].source,
    '/((?!api/|robots\\.txt|sitemap\\.xml|llms\\.txt).*)',
  )
  assert.equal(vercelConfig.rewrites[0].destination, '/index.html')

  const rewriteRegex = new RegExp(`^${vercelConfig.rewrites[0].source}$`)
  assert.equal(rewriteRegex.test('/'), true)
  assert.equal(rewriteRegex.test('/work'), true)
  assert.equal(rewriteRegex.test('/api-overview'), true)
  assert.equal(rewriteRegex.test('/api/inquiries'), false)
  assert.equal(rewriteRegex.test('/api/health'), false)
  assert.equal(rewriteRegex.test('/robots.txt'), false)
  assert.equal(rewriteRegex.test('/sitemap.xml'), false)
  assert.equal(rewriteRegex.test('/llms.txt'), false)
})

test('motion study deep-link resolver and modal copy parity stay ready while SHOW_MOTION_WORK and SHOW_PRICING remain false', () => {
  assert.equal(SHOW_PRICING, false)
  assert.equal(SHOW_MOTION_WORK, false)
  assert.deepEqual(getMotionWorkItems('en'), [])
  assert.deepEqual(getMotionWorkItems('id'), [])

  // Verify motion modal i18n keys exist in both EN and ID
  assert.ok(en.motionWork.modalAriaSuffix.length > 0)
  assert.ok(id.motionWork.modalAriaSuffix.length > 0)
  assert.ok(en.motionWork.deliverablesHeading.length > 0)
  assert.ok(id.motionWork.deliverablesHeading.length > 0)
  assert.ok(en.motionWork.notesHeading.length > 0)
  assert.ok(id.motionWork.notesHeading.length > 0)
  assert.ok(en.motionWork.requestSimilar.length > 0)
  assert.ok(id.motionWork.requestSimilar.length > 0)

  // Verify ?motion=<id> deep-link resolution when items are provided
  const sampleItems = [
    {
      id: 'sample-kinetic-loop',
      title: 'Sample Kinetic Loop',
      subtitle: 'UI Motion Walkthrough',
      format: '16:9 Loop',
      category: 'Motion Animation' as const,
      engagement: 'concept' as const,
      aspectRatio: '16:9' as const,
      deliverables: ['Loop export'],
      notes: 'Smooth easing test.',
    },
  ]
  assert.equal(resolveMotionQuery('', sampleItems).selectedMotionId, null)
  assert.equal(resolveMotionQuery('?motion=unknown', sampleItems).selectedMotionId, null)
  assert.equal(
    resolveMotionQuery('?motion=sample-kinetic-loop', sampleItems).selectedMotionId,
    'sample-kinetic-loop',
  )
  assert.equal(
    resolveMotionQuery('?motion=sample-kinetic-loop', []).selectedMotionId,
    null,
  )

  // Verify the 3 unfinished motion modal TODOs in WorkSection.tsx and CurveShowcaseCard.tsx are resolved
  const workSectionSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/WorkSection.tsx'),
    'utf-8',
  )
  const curveCardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CurveShowcaseCard.tsx'),
    'utf-8',
  )
  const unfinishedMotionTodo = `${'TODO'}(yoga): Open motion study`
  assert.equal(workSectionSrc.includes(unfinishedMotionTodo), false)
  assert.equal(curveCardSrc.includes(unfinishedMotionTodo), false)
})

test('editorial Hero unbox and AREA 17 hairline rhythm preserve original theme palette and 5-row Work showcase', () => {
  const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf-8')
  assert.equal(cssSrc.includes('--color-bg: #F5F0E8;'), true)
  assert.equal(cssSrc.includes('--color-surface: #FAF7F2;'), true)
  assert.equal(cssSrc.includes('--color-blue-deep: #2F4F7F;'), true)

  const heroSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/HeroSection.tsx'),
    'utf-8',
  )
  assert.equal(heroSrc.includes('italic text-blue-deep'), true)
  assert.equal(heroSrc.includes('lg:w-[280px]'), false)
  assert.equal(heroSrc.includes('t.hero.locationLine'), false)
  assert.equal(heroSrc.includes('btn-primary'), true)
  assert.equal(heroSrc.includes('btn-secondary'), true)

  const solutionsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/sections/SolutionsSection.tsx'),
    'utf-8',
  )
  assert.equal(solutionsSrc.includes('gap-px overflow-hidden rounded-2xl border border-border bg-border'), true)
  assert.equal(solutionsSrc.includes('btn-primary'), false)
})
