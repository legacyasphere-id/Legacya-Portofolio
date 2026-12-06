import type { IncomingMessage, ServerResponse } from 'node:http'
import process from 'node:process'

type Lang = 'en' | 'id'

export interface LeadPayload {
  name: string
  company: string
  contactInfo: string
  serviceCategory: string
  objective: string
  timeline: string
  referenceWork?: string
  notes: string
  channel: 'whatsapp' | 'email'
  lang: Lang
  website: string
  pageUrl?: string
  submittedAt: string
}

export interface InquiryEnv {
  INQUIRY_WEBHOOK_URL?: string
  INQUIRY_DATABASE_URL?: string
  INQUIRY_DATABASE_ANON_KEY?: string
  INQUIRY_ALLOWED_ORIGIN?: string
  [key: string]: string | undefined
}

export interface InquiryHandlerOptions {
  env?: InquiryEnv
  fetchImpl?: typeof fetch
}

type NodeRequestLike = IncomingMessage & {
  body?: unknown
}

type NodeResponseLike = ServerResponse & {
  status?: (code: number) => NodeResponseLike
  json?: (payload: unknown) => void
}

const MAX_BODY_BYTES = 32_768
const MAX_NAME_LENGTH = 120
const MAX_COMPANY_LENGTH = 140
const MAX_CONTACT_LENGTH = 160
const MAX_SERVICE_LENGTH = 120
const MAX_OBJECTIVE_LENGTH = 240
const MAX_TIMELINE_LENGTH = 120
const MAX_REFERENCE_LENGTH = 180
const MAX_NOTES_LENGTH = 2000
const MAX_PAGE_URL_LENGTH = 500

const SERVICE_LABELS: Record<string, { en: string; id: string }> = {
  'digital-systems': {
    en: 'Digital Experiences & Business Systems',
    id: 'Pengalaman Digital & Sistem Bisnis',
  },
  'advertising-assets': {
    en: 'Advertising & Campaign Assets',
    id: 'Materi Iklan & Visual Kampanye',
  },
  'motion-animation': {
    en: 'Motion Animation',
    id: 'Animasi Motion',
  },
  'cinematic-video': {
    en: 'Cinematic Video & Visual Production',
    id: 'Produksi Video Sinematik & Visual',
  },
  'combined-engagement': {
    en: 'Combined Brand, Creative & Digital Engagement',
    id: 'Paket Terpadu Brand, Kreatif & Sistem Digital',
  },
}

const VALIDATION_MESSAGES: Record<
  Lang,
  { missingName: string; missingContact: string; invalidContact: string }
> = {
  en: {
    missingName: 'Please enter your name so I know how to address you.',
    missingContact:
      'Please provide your email or WhatsApp number so I can reply.',
    invalidContact:
      'Please enter a valid email address (e.g. name@company.com) or phone/WhatsApp number.',
  },
  id: {
    missingName: 'Mohon isi namamu agar saya tahu harus menyapa siapa.',
    missingContact:
      'Mohon cantumkan email atau nomor WhatsApp agar saya dapat membalas pesanmu.',
    invalidContact:
      'Mohon masukkan alamat email yang valid (mis. nama@perusahaan.com) atau nomor telepon/WhatsApp.',
  },
}

const BRIEF_LABELS: Record<
  Lang,
  {
    greeting: string
    intro: string
    name: string
    company: string
    contact: string
    service: string
    objective: string
    referenceWork: string
    timeline: string
    notes: string
    notSpecified: string
  }
> = {
  en: {
    greeting: 'Hello Yoga (Legacya Sphere),',
    intro: 'I would like to discuss a project with you:',
    name: 'Name',
    company: 'Business / Brand',
    contact: 'Contact (Email / WhatsApp)',
    service: 'Service of Interest',
    objective: 'Primary Objective',
    referenceWork: 'Reference Work',
    timeline: 'Desired Timeline',
    notes: 'Project Context & Goals',
    notSpecified: 'Not specified',
  },
  id: {
    greeting: 'Halo Yoga (Legacya Sphere),',
    intro: 'Saya ingin mendiskusikan rencana proyek dengan rincian berikut:',
    name: 'Nama',
    company: 'Bisnis / Brand',
    contact: 'Kontak (Email / WhatsApp)',
    service: 'Layanan yang Diminati',
    objective: 'Tujuan Utama',
    referenceWork: 'Karya Referensi',
    timeline: 'Target Waktu',
    notes: 'Konteks & Tujuan Proyek',
    notSpecified: 'Belum dicantumkan',
  },
}

function sanitizeSingleLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  const bounded = value.slice(0, maxLength * 4)
  return bounded
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

function sanitizeMultiLine(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return ''
  const bounded = value.slice(0, maxLength * 4)
  return bounded
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength)
}

function normalizeServiceField(raw: unknown, lang: Lang): string {
  const cleaned = sanitizeSingleLine(raw, MAX_SERVICE_LENGTH)
  if (!cleaned) return ''
  const lower = cleaned.toLowerCase()
  const mapped = SERVICE_LABELS[lower]
  if (mapped) {
    return mapped[lang].slice(0, MAX_SERVICE_LENGTH)
  }
  return cleaned
}

function validateContact(
  name: string,
  contactInfo: string,
  lang: Lang,
): { valid: boolean; error: string | null } {
  const v = VALIDATION_MESSAGES[lang]
  if (!name.trim()) {
    return { valid: false, error: v.missingName }
  }
  const contact = contactInfo.trim()
  if (!contact) {
    return { valid: false, error: v.missingContact }
  }
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
  const isPhone = /^[+\d][\d\s\-()]{6,}$/.test(contact)
  if (!isEmail && !isPhone) {
    return { valid: false, error: v.invalidContact }
  }
  return { valid: true, error: null }
}

function formatBrief(payload: LeadPayload): string {
  const b = BRIEF_LABELS[payload.lang]
  const lines = [
    b.greeting,
    '',
    b.intro,
    `• ${b.name}: ${payload.name.trim() || b.notSpecified}`,
    `• ${b.company}: ${payload.company.trim() || b.notSpecified}`,
    `• ${b.contact}: ${payload.contactInfo.trim() || b.notSpecified}`,
    `• ${b.service}: ${payload.serviceCategory}`,
    `• ${b.objective}: ${payload.objective}`,
    payload.referenceWork ? `• ${b.referenceWork}: ${payload.referenceWork}` : null,
    `• ${b.timeline}: ${payload.timeline}`,
    payload.notes.trim() ? `• ${b.notes}: ${payload.notes.trim()}` : null,
  ].filter(Boolean)
  return lines.join('\n')
}

function parseInquiryPayload(
  record: Record<string, unknown>,
  lang: Lang,
): { valid: boolean; error: string | null; payload: LeadPayload | null } {
  const name = sanitizeSingleLine(record.name, MAX_NAME_LENGTH)
  const company = sanitizeSingleLine(record.company, MAX_COMPANY_LENGTH)
  const contactInfo = sanitizeSingleLine(record.contactInfo, MAX_CONTACT_LENGTH)
  const serviceCategory = normalizeServiceField(record.serviceCategory, lang)
  const objective = sanitizeSingleLine(record.objective, MAX_OBJECTIVE_LENGTH)
  const timeline = sanitizeSingleLine(record.timeline, MAX_TIMELINE_LENGTH)
  const referenceWork = sanitizeSingleLine(record.referenceWork, MAX_REFERENCE_LENGTH)
  const notes = sanitizeMultiLine(record.notes, MAX_NOTES_LENGTH)
  const pageUrl = sanitizeSingleLine(record.pageUrl, MAX_PAGE_URL_LENGTH)

  const contactCheck = validateContact(name, contactInfo, lang)
  if (!contactCheck.valid) {
    return { valid: false, error: contactCheck.error, payload: null }
  }

  if (!serviceCategory || !objective || !timeline) {
    return {
      valid: false,
      error: 'Missing required project scope fields.',
      payload: null,
    }
  }

  return {
    valid: true,
    error: null,
    payload: {
      name,
      company,
      contactInfo,
      serviceCategory,
      objective,
      timeline,
      ...(referenceWork ? { referenceWork } : {}),
      notes,
      channel: record.channel === 'email' ? 'email' : 'whatsapp',
      lang,
      website: '',
      ...(pageUrl ? { pageUrl } : {}),
      submittedAt: new Date().toISOString(),
    },
  }
}

function buildCorsHeaders(env: InquiryEnv): Record<string, string> {
  const allowedOrigin = env.INQUIRY_ALLOWED_ORIGIN?.trim() || '*'
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  })
}

function resolveDatabaseRestUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '')
  if (trimmed.includes('/rest/v1/')) {
    return trimmed
  }
  return `${trimmed}/rest/v1/inquiries`
}

async function forwardToWebhook(
  webhookUrl: string,
  payload: LeadPayload,
  brief: string,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  try {
    const res = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...payload,
        brief,
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

async function insertIntoDatabase(
  databaseUrl: string,
  anonKey: string,
  payload: LeadPayload,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  try {
    const targetUrl = resolveDatabaseRestUrl(databaseUrl)
    const res = await fetchImpl(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        name: payload.name,
        company: payload.company || null,
        contact_info: payload.contactInfo,
        service_category: payload.serviceCategory,
        objective: payload.objective,
        timeline: payload.timeline,
        reference_work: payload.referenceWork ?? null,
        notes: payload.notes || null,
        channel: payload.channel,
        lang: payload.lang,
        page_url: payload.pageUrl ?? null,
        submitted_at: payload.submittedAt,
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

export async function handleInquiryRequest(
  request: Request,
  options?: InquiryHandlerOptions,
): Promise<Response> {
  const env: InquiryEnv = options?.env ?? (process.env as InquiryEnv)
  const fetchImpl: typeof fetch = options?.fetchImpl ?? globalThis.fetch
  const cors = buildCorsHeaders(env)
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors })
  }

  if (method !== 'POST') {
    return jsonResponse(
      { ok: false, error: 'Method not allowed. Use POST.' },
      405,
      { ...cors, Allow: 'POST, OPTIONS' },
    )
  }

  let rawText = ''
  try {
    rawText = await request.text()
  } catch {
    return jsonResponse({ ok: false, error: 'Unable to read request body.' }, 400, cors)
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'Payload too large.' }, 413, cors)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400, cors)
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return jsonResponse({ ok: false, error: 'Expected JSON object payload.' }, 400, cors)
  }

  const record = parsed as Record<string, unknown>

  if (
    (typeof record.website === 'string' && record.website.trim().length > 0) ||
    (record.website !== undefined &&
      record.website !== null &&
      typeof record.website !== 'string')
  ) {
    return jsonResponse({ ok: false, error: 'Submission rejected.' }, 400, cors)
  }

  const lang: Lang = record.lang === 'id' ? 'id' : 'en'
  const built = parseInquiryPayload(record, lang)

  if (!built.valid || !built.payload) {
    return jsonResponse(
      { ok: false, error: built.error ?? 'Invalid inquiry payload.' },
      400,
      cors,
    )
  }

  const payload = built.payload
  const brief = formatBrief(payload)

  const webhookUrl = env.INQUIRY_WEBHOOK_URL?.trim() || ''
  const databaseUrl = env.INQUIRY_DATABASE_URL?.trim() || ''
  const databaseAnonKey = env.INQUIRY_DATABASE_ANON_KEY?.trim() || ''

  const hasWebhook = webhookUrl.length > 0
  const hasDatabase = databaseUrl.length > 0 && databaseAnonKey.length > 0

  if (!hasWebhook && !hasDatabase) {
    return jsonResponse(
      {
        ok: true,
        forwarded: false,
        stored: false,
        status: 'accepted_unconfigured',
      },
      202,
      cors,
    )
  }

  const [webhookOk, databaseOk] = await Promise.all([
    hasWebhook
      ? forwardToWebhook(webhookUrl, payload, brief, fetchImpl)
      : Promise.resolve(false),
    hasDatabase
      ? insertIntoDatabase(databaseUrl, databaseAnonKey, payload, fetchImpl)
      : Promise.resolve(false),
  ])

  const allSucceeded =
    (!hasWebhook || webhookOk) && (!hasDatabase || databaseOk)
  const anySucceeded = webhookOk || databaseOk

  if (allSucceeded) {
    return jsonResponse(
      { ok: true, forwarded: webhookOk, stored: databaseOk },
      201,
      cors,
    )
  }

  if (anySucceeded) {
    return jsonResponse(
      { ok: true, forwarded: webhookOk, stored: databaseOk },
      202,
      cors,
    )
  }

  return jsonResponse(
    { ok: false, error: 'Unable to deliver inquiry at this time.' },
    502,
    cors,
  )
}

async function readNodeRequestBody(req: NodeRequestLike): Promise<string> {
  if (typeof req.body === 'string') {
    return req.body
  }
  if (req.body && typeof req.body === 'object') {
    return JSON.stringify(req.body)
  }

  return new Promise<string>((resolve, reject) => {
    const chunks: Uint8Array[] = []
    let total = 0
    req.on('data', (chunk: Uint8Array | string) => {
      const buf = typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk
      total += buf.byteLength
      if (total <= MAX_BODY_BYTES + 1024) {
        chunks.push(buf)
      }
    })
    req.on('end', () => {
      const merged = new Uint8Array(chunks.reduce((acc, c) => acc + c.byteLength, 0))
      let offset = 0
      for (const c of chunks) {
        merged.set(c, offset)
        offset += c.byteLength
      }
      resolve(new TextDecoder().decode(merged))
    })
    req.on('error', reject)
  })
}

export default async function handler(
  req: Request | NodeRequestLike,
  res?: NodeResponseLike,
): Promise<Response | void> {
  if (req instanceof Request || !res) {
    return handleInquiryRequest(req as Request)
  }

  const method = (req.method ?? 'GET').toUpperCase()
  const host = req.headers.host ?? 'localhost'
  const url = `https://${host}${req.url ?? '/api/inquiries'}`
  const headers = new Headers()
  for (const [key, val] of Object.entries(req.headers)) {
    if (typeof val === 'string') {
      headers.set(key, val)
    } else if (Array.isArray(val)) {
      headers.set(key, val.join(', '))
    }
  }

  const body =
    method === 'GET' || method === 'HEAD' || method === 'OPTIONS'
      ? undefined
      : await readNodeRequestBody(req)

  const webReq = new Request(url, { method, headers, body })
  const webRes = await handleInquiryRequest(webReq)

  res.statusCode = webRes.status
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value)
  })
  const responseText = await webRes.text()
  res.end(responseText)
}
