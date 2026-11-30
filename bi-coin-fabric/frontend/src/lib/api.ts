const API_BASE = import.meta.env.VITE_API_URL || '/api'

let currentToken = ''
let unauthorizedHandler: (() => void) | undefined
export function hasAccessToken() {
  return Boolean(currentToken)
}

export function setAccessToken(token: string) {
  currentToken = token
}

export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
  return () => { unauthorizedHandler = undefined }
}

export interface LoginResponse {
  access_token: string
  token_type: string
  expires_in: number
  role: string
}

export interface MeResponse {
  username: string
  role: string
}

export const restrictionReasonOptions = [
  { value: 'dttot', label: 'DTTOT' },
  { value: 'authority_order', label: 'Authority order' },
  { value: 'internal_review', label: 'Internal review' },
] as const

export type RestrictionReason = typeof restrictionReasonOptions[number]['value']

export const dttotResultOptions = [
  { value: 'not_listed', label: 'Not listed' },
  { value: 'listed', label: 'Listed' },
] as const

export type DttotResult = typeof dttotResultOptions[number]['value']

export const closeReasonOptions = [
  { value: 'data_missing', label: 'Data missing' },
  { value: 'fictitious', label: 'Fictitious identity' },
  { value: 'identity_doubtful', label: 'Identity doubtful' },
  { value: 'customer_request', label: 'Customer request' },
] as const

export type CloseReason = typeof closeReasonOptions[number]['value']

export interface SubjectView {
  subject_id: string
  category: 'retail'
  status: 'pending' | 'rejected' | 'active' | 'closed'
  protected: boolean
  restricted: boolean
  restriction_reason: string
  reviewer_id: string
  authority_evidence_ref: string
  limits: { per_transaction: string; daily: string; monthly: string; holdings: string }
  low_risk: boolean
  low_risk_reason?: string
  approved_at?: number
  verified: boolean
  verified_at?: number
  closed_at?: number
  close_reason?: string
}

export interface ReviewInput {
  dttot_result: DttotResult
  low_risk: boolean
  low_risk_reason: string
}

export interface PaymentReceipt {
  reference: string
  from: string
  to: string
  amount: number
  kind: string
}

export interface CddCeilings {
  unverified_holdings: string
  verified_holdings: string
}

export interface MonitoringAlert {
  alert_id: string
  subject_id: string
  rule: 'R1' | 'R2' | 'R3'
  detail: string
  status: 'open' | 'confirmed'
  created_at: string
}

export interface SederhanaRegisterRow {
  subject_id: string
  low_risk_reason: string
  approved_at: string | number
}

export interface LimitsInput {
  per_transaction: string
  daily: string
  monthly: string
  holdings: string
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }
  if (currentToken) headers['Authorization'] = `Bearer ${currentToken}`
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options?.headers ?? {}) },
  })
  if (res.status === 401) {
    setAccessToken('')
    unauthorizedHandler?.()
  }
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(formatApiError(err, res.status, res.statusText))
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export function formatApiError(body: unknown, status = 0, statusText = '') {
  if (body && typeof body === 'object') {
    const record = body as { message?: unknown; detail?: unknown }
    if (typeof record.message === 'string' && record.message.trim()) return record.message
    if (Array.isArray(record.detail)) {
      const first = record.detail[0]
      if (first && typeof first === 'object' && typeof (first as { msg?: unknown }).msg === 'string') {
        return (first as { msg: string }).msg
      }
      if (typeof first === 'string') return first
    }
  }
  if (status >= 500) return 'The service is unavailable. Try again.'
  return statusText || 'The request could not be completed.'
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The request could not be completed.'
}

export function getHealth() { return request<{ status: string }>('/health') }
export function login(data: { username: string; password: string }) {
  return request<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) })
}
export function getMe() { return request<MeResponse>('/auth/me') }

function post<T>(path: string, data?: unknown, idempotencyKey?: string) {
  return request<T>(path, {
    method: 'POST',
    ...(idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {}),
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  })
}

export function getIdentity() { return request<string>('/identities/me') }
export function createSubject(data: { legal_name: string; document_type: string; document_number: string; address: string; birth_place: string; birth_date: string; document: File }) {
  const form = new FormData()
  form.append('category', 'retail')
  form.append('legal_name', data.legal_name)
  form.append('document_type', data.document_type)
  form.append('document_number', data.document_number)
  form.append('address', data.address)
  form.append('birth_place', data.birth_place)
  form.append('birth_date', data.birth_date)
  form.append('document', data.document)
  return request<{ status: string; subject_id: string }>('/subjects', { method: 'POST', body: form })
}
export function openWallet(data: { subject_id: string }) {
  return post<{ status: string }>('/customer-wallets', data)
}
export function getBalance(subjectID: string) {
  return request<string>('/customer-wallets/' + encodeURIComponent(subjectID) + '/balance')
}
export function transferFunds(data: { from: string; to: string; amount: string }, idempotencyKey: string) {
  return post<PaymentReceipt>('/retail-transfers', data, idempotencyKey)
}
export function getSubject(subjectID: string) {
  return request<SubjectView>('/subjects/' + encodeURIComponent(subjectID))
}
export function protectSubject(subjectID: string) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/endorsement-policies')
}
export function recordReview(subjectID: string, data: ReviewInput) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/reviews', data)
}
export function verifySubject(subjectID: string, evidence_ref: string) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/verifications', { evidence_ref })
}
export function updateSubject(subjectID: string, data: { document: File; dttot_result: DttotResult }) {
  const form = new FormData()
  form.append('document', data.document)
  form.append('dttot_result', data.dttot_result)
  return request<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/updates', { method: 'POST', body: form })
}
export function closeSubject(subjectID: string, reason: CloseReason) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/closures', { reason })
}
export function revokeLowRisk(subjectID: string) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/low-risk-revocations')
}
export function setLimits(subjectID: string, data: LimitsInput) {
  return request<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/limits', {
    method: 'PUT', body: JSON.stringify(data),
  })
}
export function decideSubject(subjectID: string, approved: boolean) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/decisions', { approved })
}
export function restrictSubject(subjectID: string, reason_code: RestrictionReason) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/restrictions', { reason_code })
}
export function requestSubjectRelease(subjectID: string, authority_evidence_ref: string) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/restriction-release-requests', { authority_evidence_ref })
}
export function approveSubjectRelease(subjectID: string) {
  return post<{ status: string }>('/subjects/' + encodeURIComponent(subjectID) + '/restriction-release-decisions')
}
export type StaffRole = 'kyc_reviewer' | 'compliance_officer'
export function createStaff(clientID: string) {
  return post<{ status: string }>('/staff', { client_id: clientID })
}
export function protectStaff(clientID: string) {
  return post<{ status: string }>('/staff/' + encodeURIComponent(clientID) + '/endorsement-policies')
}
export function setStaffRole(clientID: string, role: StaffRole) {
  return request<{ status: string }>('/staff/' + encodeURIComponent(clientID) + '/role', {
    method: 'PUT', body: JSON.stringify({ role }),
  })
}
export function convertToRetail(data: { distributor_id: string; amount: string }, idempotencyKey: string) {
  return post<PaymentReceipt>('/conversions', data, idempotencyKey)
}
export function fundWallet(data: { subject_id: string; distributor_id: string; amount: string }, idempotencyKey: string) {
  return post<PaymentReceipt>('/wallet-fundings', data, idempotencyKey)
}
export function initializeMonetary() {
  return post<{ status: string }>('/monetary-initializations')
}
export function registerDistributor(data: { distributor_id: string }) {
  return post<{ status: string }>('/distributors', data)
}
export function issueRupiah(data: { distributor_id: string; amount: string }, idempotencyKey: string) {
  return post<{ status: string }>('/issuances', data, idempotencyKey)
}
export function redeemReserve(data: { distributor_id: string; amount: string }, idempotencyKey: string) {
  return post<{ status: string }>('/reserve-redemptions', data, idempotencyKey)
}
export function getCddCeilings() { return request<CddCeilings>('/cdd-ceilings') }
export function setCddCeilings(data: CddCeilings) {
  return request<{ status: string }>('/cdd-ceilings', { method: 'PUT', body: JSON.stringify(data) })
}
export function getSederhanaRegister() { return request<SederhanaRegisterRow[]>('/sederhana-register') }
export function getMonitoringAlerts() { return request<MonitoringAlert[]>('/monitoring-alerts') }
export function confirmMonitoringAlert(alertID: string) {
  return post<{ status: string }>('/monitoring-alerts/' + encodeURIComponent(alertID) + '/confirmations')
}
export function getWholesaleSupply() { return request<string>('/supply/wholesale') }
export function getRetailSupply() { return request<string>('/supply/retail') }
export function getTotalSupply() { return request<string>('/supply/total') }
export function getReserve(distributorID: string) {
  return request<string>('/distributors/' + encodeURIComponent(distributorID) + '/reserve')
}
export function getRetailFloat(distributorID: string) {
  return request<string>('/distributors/' + encodeURIComponent(distributorID) + '/float')
}
