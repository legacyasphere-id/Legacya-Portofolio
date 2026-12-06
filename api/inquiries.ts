import type { IncomingMessage, ServerResponse } from 'node:http'
import process from 'node:process'
import { composeInquiryBrief } from '../src/core/inquiry'
import { buildLeadPayload, type LeadPayload } from '../src/core/leadCapture'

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

  const lang = record.lang === 'id' ? 'id' : 'en'
  const built = buildLeadPayload(
    {
      name: typeof record.name === 'string' ? record.name : '',
      company: typeof record.company === 'string' ? record.company : '',
      contactInfo: typeof record.contactInfo === 'string' ? record.contactInfo : '',
      serviceCategory:
        typeof record.serviceCategory === 'string' ? record.serviceCategory : '',
      objective: typeof record.objective === 'string' ? record.objective : '',
      timeline: typeof record.timeline === 'string' ? record.timeline : '',
      referenceWork:
        typeof record.referenceWork === 'string' ? record.referenceWork : undefined,
      notes: typeof record.notes === 'string' ? record.notes : '',
      channel: record.channel === 'email' ? 'email' : 'whatsapp',
      lang,
      website: '',
      pageUrl: typeof record.pageUrl === 'string' ? record.pageUrl : undefined,
    },
    lang,
  )

  if (built.honeypot) {
    return jsonResponse({ ok: false, error: 'Submission rejected.' }, 400, cors)
  }

  if (!built.valid || !built.payload) {
    return jsonResponse(
      { ok: false, error: built.error ?? 'Invalid inquiry payload.' },
      400,
      cors,
    )
  }

  const payload = built.payload
  const brief = composeInquiryBrief(
    {
      serviceCategory: payload.serviceCategory,
      objective: payload.objective,
      timeline: payload.timeline,
      referenceWork: payload.referenceWork,
      name: payload.name,
      company: payload.company,
      contactInfo: payload.contactInfo,
      notes: payload.notes,
    },
    payload.lang,
  )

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
