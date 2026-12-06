import type { Lang } from '../i18n/context'
import {
  SERVICE_CATEGORY_IDS,
  type ServiceCategoryId,
  resolveServiceId,
  resolveServiceLabel,
  validateInquiryInput,
} from './inquiry'

export const INQUIRY_DRAFT_STORAGE_KEY = 'legacya-inquiry-draft'

export const MAX_NAME_LENGTH = 120
export const MAX_COMPANY_LENGTH = 140
export const MAX_CONTACT_LENGTH = 160
export const MAX_SERVICE_LENGTH = 120
export const MAX_OBJECTIVE_LENGTH = 240
export const MAX_TIMELINE_LENGTH = 120
export const MAX_REFERENCE_LENGTH = 180
export const MAX_NOTES_LENGTH = 2000
export const MAX_PAGE_URL_LENGTH = 500

export interface LeadCaptureInput {
  name: string
  company?: string
  contactInfo: string
  serviceCategory: string
  objective: string
  timeline: string
  referenceWork?: string
  notes?: string
  channel?: 'whatsapp' | 'email'
  lang?: Lang
  website?: string
  pageUrl?: string
}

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

export interface LeadPayloadResult {
  valid: boolean
  honeypot: boolean
  error: string | null
  payload: LeadPayload | null
}

export interface InquiryDraft {
  serviceId: ServiceCategoryId
  objectiveIdx: number
  timelineIdx: number
  referenceWork: string
  name: string
  company: string
  contactInfo: string
  notes: string
}

export interface DraftStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface SubmitLeadOptions {
  endpoint?: string
  hostname?: string
  fetchImpl?: typeof fetch
}

export interface SubmitLeadResult {
  ok: boolean
  status: number | null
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
  if ((SERVICE_CATEGORY_IDS as readonly string[]).includes(lower)) {
    return resolveServiceLabel(lower, lang).slice(0, MAX_SERVICE_LENGTH)
  }
  return cleaned
}

export function buildLeadPayload(
  input: LeadCaptureInput,
  lang: Lang = 'en',
): LeadPayloadResult {
  if (typeof input.website === 'string' && input.website.trim().length > 0) {
    return {
      valid: false,
      honeypot: true,
      error: null,
      payload: null,
    }
  }

  const effectiveLang: Lang = input.lang === 'id' || lang === 'id' ? 'id' : 'en'
  const name = sanitizeSingleLine(input.name, MAX_NAME_LENGTH)
  const company = sanitizeSingleLine(input.company, MAX_COMPANY_LENGTH)
  const contactInfo = sanitizeSingleLine(input.contactInfo, MAX_CONTACT_LENGTH)
  const serviceCategory = normalizeServiceField(input.serviceCategory, effectiveLang)
  const objective = sanitizeSingleLine(input.objective, MAX_OBJECTIVE_LENGTH)
  const timeline = sanitizeSingleLine(input.timeline, MAX_TIMELINE_LENGTH)
  const referenceWork = sanitizeSingleLine(input.referenceWork, MAX_REFERENCE_LENGTH)
  const notes = sanitizeMultiLine(input.notes, MAX_NOTES_LENGTH)
  const pageUrl = sanitizeSingleLine(input.pageUrl, MAX_PAGE_URL_LENGTH)

  const contactValidation = validateInquiryInput({ name, contactInfo }, effectiveLang)
  if (!contactValidation.valid) {
    return {
      valid: false,
      honeypot: false,
      error: contactValidation.error,
      payload: null,
    }
  }

  if (!serviceCategory || !objective || !timeline) {
    return {
      valid: false,
      honeypot: false,
      error: 'Missing required project scope fields.',
      payload: null,
    }
  }

  const payload: LeadPayload = {
    name,
    company,
    contactInfo,
    serviceCategory,
    objective,
    timeline,
    ...(referenceWork ? { referenceWork } : {}),
    notes,
    channel: input.channel === 'email' ? 'email' : 'whatsapp',
    lang: effectiveLang,
    website: '',
    ...(pageUrl ? { pageUrl } : {}),
    submittedAt: new Date().toISOString(),
  }

  return {
    valid: true,
    honeypot: false,
    error: null,
    payload,
  }
}

function getDefaultStorage(): DraftStorageLike | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function clampIndex(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 20) {
    return fallback
  }
  return value
}

export function loadInquiryDraft(
  storage: DraftStorageLike | null = getDefaultStorage(),
): InquiryDraft | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(INQUIRY_DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<InquiryDraft> | null
    if (!parsed || typeof parsed !== 'object') return null

    const rawService = typeof parsed.serviceId === 'string' ? parsed.serviceId : 'digital-systems'
    const serviceId: ServiceCategoryId = (SERVICE_CATEGORY_IDS as readonly string[]).includes(
      rawService,
    )
      ? (rawService as ServiceCategoryId)
      : resolveServiceId(rawService)

    return {
      serviceId,
      objectiveIdx: clampIndex(parsed.objectiveIdx, 0),
      timelineIdx: clampIndex(parsed.timelineIdx, 1),
      referenceWork: sanitizeSingleLine(parsed.referenceWork, MAX_REFERENCE_LENGTH),
      name: sanitizeSingleLine(parsed.name, MAX_NAME_LENGTH),
      company: sanitizeSingleLine(parsed.company, MAX_COMPANY_LENGTH),
      contactInfo: sanitizeSingleLine(parsed.contactInfo, MAX_CONTACT_LENGTH),
      notes: sanitizeMultiLine(parsed.notes, MAX_NOTES_LENGTH),
    }
  } catch {
    return null
  }
}

export function saveInquiryDraft(
  draft: InquiryDraft,
  storage: DraftStorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return
  try {
    const cleanDraft: InquiryDraft = {
      serviceId: (SERVICE_CATEGORY_IDS as readonly string[]).includes(draft.serviceId)
        ? draft.serviceId
        : 'digital-systems',
      objectiveIdx: clampIndex(draft.objectiveIdx, 0),
      timelineIdx: clampIndex(draft.timelineIdx, 1),
      referenceWork: sanitizeSingleLine(draft.referenceWork, MAX_REFERENCE_LENGTH),
      name: sanitizeSingleLine(draft.name, MAX_NAME_LENGTH),
      company: sanitizeSingleLine(draft.company, MAX_COMPANY_LENGTH),
      contactInfo: sanitizeSingleLine(draft.contactInfo, MAX_CONTACT_LENGTH),
      notes: sanitizeMultiLine(draft.notes, MAX_NOTES_LENGTH),
    }
    storage.setItem(INQUIRY_DRAFT_STORAGE_KEY, JSON.stringify(cleanDraft))
  } catch {
    // Ignore private-browsing or quota storage errors
  }
}

export function clearInquiryDraft(
  storage: DraftStorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return
  try {
    storage.removeItem(INQUIRY_DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage removal errors
  }
}

function readEnvEndpoint(): string {
  if (
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_INQUIRY_ENDPOINT === 'string'
  ) {
    return import.meta.env.VITE_INQUIRY_ENDPOINT.trim()
  }
  return ''
}

export function resolveInquiryEndpoint(
  options?: Pick<SubmitLeadOptions, 'endpoint' | 'hostname'>,
): string | null {
  const configuredEndpoint =
    options && options.endpoint !== undefined
      ? options.endpoint.trim()
      : readEnvEndpoint()

  if (configuredEndpoint.length > 0) {
    return configuredEndpoint
  }

  const hostname = (
    options?.hostname ??
    (typeof window !== 'undefined' ? window.location.hostname : '')
  ).toLowerCase()

  if (hostname.endsWith('github.io')) {
    return null
  }

  return '/api/inquiries'
}

export async function submitLeadCapture(
  payload: LeadPayload,
  options?: SubmitLeadOptions,
): Promise<SubmitLeadResult> {
  try {
    if (payload.website && payload.website.trim().length > 0) {
      return { ok: false, status: null }
    }

    const endpoint = resolveInquiryEndpoint(options)
    if (!endpoint) {
      return { ok: false, status: null }
    }

    const fetchFn = options?.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined)
    if (!fetchFn) {
      return { ok: false, status: null }
    }

    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      keepalive: true,
    })

    return {
      ok: response.ok,
      status: response.status,
    }
  } catch {
    return {
      ok: false,
      status: null,
    }
  }
}
