import { useState } from 'react'
import type { ReactNode } from 'react'
import { restrictionReasonOptions } from '../lib/api'
import type { CddCeilings, PaymentReceipt, SubjectView } from '../lib/api'

export interface Outcome {
  action: string
  value: unknown
}

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export function formatRupiah(value: string | number) {
  const amount = Number(value)
  return Number.isFinite(amount) ? rupiah.format(amount) : String(value)
}

function shortID(id: string) {
  return id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id
}

function Fields({ children }: { children: ReactNode }) {
  return <dl className="result-fields">{children}</dl>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button type="button" className="secondary-button" onClick={() => { void navigator.clipboard.writeText(text).then(() => setCopied(true)) }}>
      {copied ? 'Copied' : 'Copy ID'}
    </button>
  )
}

function SubjectSummary({ view }: { view: SubjectView }) {
  const reason = restrictionReasonOptions.find(option => option.value === view.restriction_reason)?.label ?? view.restriction_reason
  return (
    <section aria-label="Subject status">
      <h3>Subject status</h3>
      <Fields>
        <Field label="Status">{view.status}</Field>
        <Field label="Verified">{view.verified ? 'yes' : 'no'}</Field>
        <Field label="Restricted">{view.restricted ? `yes (${reason})` : 'no'}</Field>
        <Field label="Low risk">{view.low_risk ? 'yes' : 'no'}</Field>
        <Field label="Per transaction">{formatRupiah(view.limits.per_transaction)}</Field>
        <Field label="Daily">{formatRupiah(view.limits.daily)}</Field>
        <Field label="Monthly">{formatRupiah(view.limits.monthly)}</Field>
        <Field label="Holdings">{formatRupiah(view.limits.holdings)}</Field>
      </Fields>
    </section>
  )
}

function CreatedSummary({ subjectID }: { subjectID: string }) {
  return (
    <section aria-label="Subject created">
      <h3>Subject created</h3>
      <p className="muted">Share this ID with the payer. A payee needs it to receive a payment.</p>
      <p><code>{subjectID}</code></p>
      <CopyButton text={subjectID} />
    </section>
  )
}

const receiptTitle: Record<string, string> = { transfer: 'Payment sent', conversion: 'Conversion done', funding: 'Wallet funded' }

function ReceiptSummary({ receipt }: { receipt: PaymentReceipt }) {
  return (
    <section aria-label="Receipt">
      <h3>{receiptTitle[receipt.kind] ?? 'Done'}</h3>
      <Fields>
        <Field label="Amount">{formatRupiah(receipt.amount)}</Field>
        <Field label="From">{shortID(receipt.from)}</Field>
        <Field label="To">{shortID(receipt.to)}</Field>
        <Field label="Reference">{shortID(receipt.reference)}</Field>
      </Fields>
    </section>
  )
}

function summary({ action, value }: Outcome): ReactNode {
  switch (action) {
    case 'Read subject':
      return <SubjectSummary view={value as SubjectView} />
    case 'Create pending subject':
      return <CreatedSummary subjectID={(value as { subject_id: string }).subject_id} />
    case 'Check balance':
      return <section aria-label="Balance"><h3>Balance</h3><p className="result-amount">{formatRupiah(value as string)}</p></section>
    case 'Pay':
    case 'Convert to retail float':
    case 'Wallet funding':
      return <ReceiptSummary receipt={value as PaymentReceipt} />
    case 'Issuance':
    case 'Redemption': {
      const done = value as { distributor_id: string; amount: string }
      return <section aria-label={action}><h3>{action === 'Issuance' ? 'Issued' : 'Redeemed'}</h3><p className="result-amount">{formatRupiah(done.amount)}</p><p className="muted">Distributor {done.distributor_id}</p></section>
    }
    case 'Load ceilings': {
      const ceilings = value as CddCeilings
      return (
        <section aria-label="CDD ceilings">
          <h3>CDD ceilings</h3>
          <Fields>
            <Field label="Unverified holdings">{formatRupiah(ceilings.unverified_holdings)}</Field>
            <Field label="Verified holdings">{formatRupiah(ceilings.verified_holdings)}</Field>
          </Fields>
        </section>
      )
    }
    default:
      return null
  }
}

export default function ResultCard({ outcome }: { outcome: Outcome }) {
  const raw = typeof outcome.value === 'string' ? outcome.value : JSON.stringify(outcome.value, null, 2) ?? String(outcome.value)
  return (
    <section className="surface-card result-card">
      {summary(outcome)}
      <details className="result-details">
        <summary>Details</summary>
        <pre>{raw}</pre>
      </details>
    </section>
  )
}
