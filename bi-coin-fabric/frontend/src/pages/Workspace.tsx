import { useRef, useState } from 'react'
import type { Role, Tab } from '../App'
import {
  approveSubjectRelease,
  closeSubject,
  confirmMonitoringAlert,
  convertToRetail,
  createStaff,
  createSubject,
  decideSubject,
  fundWallet,
  getCddCeilings,
  getErrorMessage,
  getMonitoringAlerts,
  getSederhanaRegister,
  getBalance,
  getIdentity,
  getSubject,
  initializeMonetary,
  issueRupiah,
  openWallet,
  protectStaff,
  protectSubject,
  recordReview,
  redeemReserve,
  registerDistributor,
  requestSubjectRelease,
  restrictSubject,
  revokeLowRisk,
  setCddCeilings,
  setLimits,
  setStaffRole,
  closeReasonOptions,
  dttotResultOptions,
  restrictionReasonOptions,
  transferFunds,
  updateSubject,
  verifySubject,
} from '../lib/api'
import type { CddCeilings, MonitoringAlert, SederhanaRegisterRow, CloseReason, DttotResult, LimitsInput, RestrictionReason, StaffRole } from '../lib/api'
import ResultCard from '../components/ResultCard'
import type { Outcome } from '../components/ResultCard'
import SupplyPanel from '../components/SupplyPanel'

function ActionButton({ label, working, disabled, onClick }: { label: string; working: boolean; disabled?: boolean; onClick: () => void }) {
  return <button className="primary-button" type="button" disabled={disabled || working} onClick={onClick}>{working ? 'Working…' : label}</button>
}

export default function OrganizationWorkspace({ role, section }: { role: Role; section: Tab }) {
  const [subjectID, setSubjectID] = useState('')
  const [destinationID, setDestinationID] = useState('')
  const [distributorID, setDistributorID] = useState('retail-bank')
  const [legalName, setLegalName] = useState('')
  const [documentType, setDocumentType] = useState('ktp')
  const [documentNumber, setDocumentNumber] = useState('')
  const [address, setAddress] = useState('')
  const [birthPlace, setBirthPlace] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [amount, setAmount] = useState('')
  const [approved, setApproved] = useState(true)
  const [limits, setLimitFields] = useState<LimitsInput>({ per_transaction: '', daily: '', monthly: '', holdings: '' })
  const [dttot, setDttot] = useState<DttotResult>('not_listed')
  const [lowRisk, setLowRisk] = useState(true)
  const [lowRiskReason, setLowRiskReason] = useState('capped product')
  const [evidenceRef, setEvidenceRef] = useState('')
  const [updateFile, setUpdateFile] = useState<File | null>(null)
  const [updateDttot, setUpdateDttot] = useState<DttotResult>('not_listed')
  const [closeReason, setCloseReason] = useState<CloseReason>('data_missing')
  const [alerts, setAlerts] = useState<MonitoringAlert[] | null>(null)
  const [register, setRegister] = useState<SederhanaRegisterRow[] | null>(null)
  const [ceilings, setCeilings] = useState<CddCeilings>({ unverified_holdings: '2000000', verified_holdings: '20000000' })
  const [reason, setReason] = useState<RestrictionReason>('dttot')
  const [authorityRef, setAuthorityRef] = useState('')
  const [staffClientID, setStaffClientID] = useState('')
  const [staffRole, setStaffRoleChoice] = useState<StaffRole>('kyc_reviewer')
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<Outcome | null>(null)
  const [supplyVersion, setSupplyVersion] = useState(0)
  const keys = useRef<Record<string, string>>({})

  const customer = role === 'authenticated' || role === 'kyc_verified'
  const canPay = role === 'kyc_verified'
  const distributor = role === 'distributor'
  const distributorRoles = role === 'distributor'
  const centralBank = role === 'bank_indonesia'
  const customerIdentity = customer && section === 'identity'
  const customerWallet = canPay && section === 'wallet'
  const customerTransfer = canPay && section === 'transfer'
  const distributorApproval = distributor && section === 'approval'
  const distributorRestrictions = distributor && section === 'restrictions'
  const distributorFunding = distributor && section === 'funding'
  const validatorAudit = role === 'auditor' && section === 'audit'
  const complianceView = !customer && section === 'compliance'
  const centralCeilings = centralBank && section === 'ceilings'
  const centralMonetary = centralBank && section === 'monetary'
  const centralStaff = centralBank && section === 'staff'
  const permitted = customerIdentity || customerWallet || customerTransfer || distributorApproval || distributorRestrictions || distributorFunding || validatorAudit || complianceView || centralCeilings || centralMonetary || centralStaff
  const organization = customer ? 'Retail Customer' : distributor ? 'Distributor' : centralBank ? 'Bank Indonesia' : 'Auditor'
  const sectionTitle: Partial<Record<Tab, string>> = {
    identity: 'Subject onboarding', wallet: 'Wallet', transfer: 'Pay',
    approval: 'Subject approval', compliance: 'Compliance', ceilings: 'CDD ceilings', restrictions: 'Restrictions',
  funding: 'Reserve and float', monetary: 'Monetary operations', audit: 'Subject record', staff: 'Staff roles',
  }
  const hasSubject = subjectID.trim() !== ''
  const hasAmount = /^[0-9]+$/.test(amount)
  const hasStaffClient = staffClientID.trim() !== ''
  const hasEvidenceRef = /^[0-9a-f]{64}$/i.test(evidenceRef)
  const readSubject = <ActionButton label="Read subject" working={busy === 'Read subject'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Read subject', () => getSubject(subjectID.trim()))} />

  async function run(label: string, action: () => Promise<unknown>, retryKey?: string) {
    setBusy(label)
    setNotice('')
    setError('')
    try {
      setResult({ action: label, value: await action() })
      setNotice(label + ' completed.')
      if (retryKey) delete keys.current[retryKey]
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy('')
    }
  }

  function retryKey(name: string) {
    return keys.current[name] ?? (keys.current[name] = crypto.randomUUID())
  }

  const amountField = (
    <label className="app-label" htmlFor="amount">
      <span>Amount in rupiah (integer)</span>
      <input id="amount" className="app-input" value={amount} onChange={event => setAmount(event.target.value)} inputMode="numeric" pattern="[0-9]+" />
    </label>
  )

  if (!permitted) {
    return <div className="workspace-stack"><section className="surface-card"><h2>{organization}</h2><p>This organization role cannot access this function.</p></section></div>
  }

  return (
    <div className="workspace-stack">
      <section className="workspace-heading">
        <div>
          <div className="eyebrow">{organization}</div>
          <h2>{sectionTitle[section]}</h2>
          <p className="muted">{role === 'auditor' ? 'Read-only access. This role cannot change any record.' : 'Each action is signed by the ledger identity linked to this login.'}</p>
        </div>
      </section>

      <div className="banner">Use synthetic records only. Subjects are identified by pseudonymous IDs.</div>

      {(customer || distributorRoles || validatorAudit) && <section className="surface-card">
        <label className="app-label" htmlFor="subject-id">
          <span>Pseudonymous subject ID</span>
          <input id="subject-id" className="app-input" value={subjectID} onChange={event => setSubjectID(event.target.value)} placeholder="Hex subject ID, for example 3f9a1c07…" autoComplete="off" />
        </label>
      </section>}

      {customerIdentity && <article className="surface-card">
        <h3>Onboarding</h3>
        <p className="muted">Submit your details. A KYC reviewer must approve them before you can open a wallet.</p>
        <label className="app-label" htmlFor="legal-name"><span>Legal name</span><input id="legal-name" className="app-input" value={legalName} onChange={event => setLegalName(event.target.value)} autoComplete="off" /></label>
        <label className="app-label" htmlFor="address"><span>Address</span><input id="address" className="app-input" value={address} onChange={event => setAddress(event.target.value)} autoComplete="off" /></label>
        <label className="app-label" htmlFor="birth-place"><span>Birth place</span><input id="birth-place" className="app-input" value={birthPlace} onChange={event => setBirthPlace(event.target.value)} autoComplete="off" /></label>
        <label className="app-label" htmlFor="birth-date"><span>Birth date</span><input id="birth-date" className="app-input" type="date" value={birthDate} onChange={event => setBirthDate(event.target.value)} /></label>
        <label className="app-label" htmlFor="document-type"><span>Document type</span><select id="document-type" className="app-input" value={documentType} onChange={event => setDocumentType(event.target.value)}><option value="ktp">KTP</option><option value="passport">Passport</option></select></label>
        <label className="app-label" htmlFor="document-number"><span>Document number</span><input id="document-number" className="app-input" value={documentNumber} onChange={event => setDocumentNumber(event.target.value)} autoComplete="off" /></label>
        <label className="app-label" htmlFor="document"><span>Identity document (PNG or JPEG, at most 2 MB)</span><input id="document" className="app-input" type="file" accept="image/png,image/jpeg" onChange={event => setDocumentFile(event.target.files?.[0] ?? null)} /></label>
        <div className="button-row">
          <ActionButton label="Check mapped identity" working={busy === 'Check mapped identity'} disabled={Boolean(busy)} onClick={() => void run('Check mapped identity', getIdentity)} />
          <ActionButton label="Create pending subject" working={busy === 'Create pending subject'} disabled={!legalName.trim() || !documentNumber.trim() || !address.trim() || !birthPlace.trim() || !birthDate || !documentFile || Boolean(busy)} onClick={() => void run('Create pending subject', async () => { if (!documentFile) throw new Error('Choose a PNG or JPEG document first.'); const response = await createSubject({ legal_name: legalName.trim(), document_type: documentType, document_number: documentNumber.trim(), address: address.trim(), birth_place: birthPlace.trim(), birth_date: birthDate, document: documentFile }); setSubjectID(response.subject_id); return response })} />
        </div>
      </article>}

      {customerWallet && <article className="surface-card">
        <h3>Wallet</h3>
        <p className="muted">Wallet opening requires an active, approved subject.</p>
        <div className="button-row">
          <ActionButton label="Open wallet" working={busy === 'Open wallet'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Open wallet', () => openWallet({ subject_id: subjectID.trim() }))} />
          <ActionButton label="Check balance" working={busy === 'Check balance'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Check balance', () => getBalance(subjectID.trim()))} />
        </div>
      </article>}

      {customerTransfer && <article className="surface-card">
        <h3>Pay</h3>
        <p className="muted">Send rupiah to another subject. The recipient needs an active wallet.</p>
        <label className="app-label" htmlFor="destination-id">
          <span>Recipient subject ID</span>
          <input id="destination-id" className="app-input" value={destinationID} onChange={event => setDestinationID(event.target.value)} autoComplete="off" />
        </label>
        {amountField}
        <ActionButton label="Pay" working={busy === 'Pay'} disabled={!hasSubject || !destinationID.trim() || !hasAmount || Boolean(busy)} onClick={() => void run('Pay', () => transferFunds({ from: subjectID.trim(), to: destinationID.trim(), amount }, retryKey('transfer')), 'transfer')} />
      </article>}

      {distributorApproval && <article className="surface-card">
        <h3>Distributor approval</h3>
        <p className="muted">Review, set limits, approve and verify a subject. Sign in as the KYC reviewer.</p>
        {readSubject}
                <ActionButton label="Protect subject" working={busy === 'Protect subject'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Protect subject', () => protectSubject(subjectID.trim()))} />
        <h4>Review (CDD Sederhana)</h4>
        <fieldset>
          <legend>DTTOT result</legend>
          {dttotResultOptions.map(option => <label className="checkbox-label" key={option.value}><input type="radio" name="dttot" value={option.value} checked={dttot === option.value} onChange={() => setDttot(option.value)} />{option.label}</label>)}
        </fieldset>
        <label className="checkbox-label"><input type="checkbox" checked={lowRisk} onChange={event => setLowRisk(event.target.checked)} />Low risk</label>
        <label className="app-label" htmlFor="low-risk-reason"><span>Low-risk reason</span><input id="low-risk-reason" className="app-input" value={lowRiskReason} onChange={event => setLowRiskReason(event.target.value)} autoComplete="off" /></label>
        <div className="button-row">
          <ActionButton label="Record review" working={busy === 'Record review'} disabled={!hasSubject || (lowRisk && !lowRiskReason.trim()) || Boolean(busy)} onClick={() => void run('Record review', () => recordReview(subjectID.trim(), { dttot_result: dttot, low_risk: lowRisk, low_risk_reason: lowRiskReason.trim() }))} />
          <label className="app-label" htmlFor="decision"><span>Decision</span><select id="decision" className="app-input" value={approved ? 'approve' : 'reject'} onChange={event => setApproved(event.target.value === 'approve')}><option value="approve">Approve</option><option value="reject">Reject</option></select></label>
          <ActionButton label="Apply decision" working={busy === 'Apply decision'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Apply decision', () => decideSubject(subjectID.trim(), approved))} />
        </div>
        <h4>Limits (integer rupiah strings)</h4>
        <div className="panel-grid">
          {(['per_transaction', 'daily', 'monthly', 'holdings'] as const).map(field => (
            <label className="app-label" htmlFor={'limit-' + field} key={field}>
              <span>{field.replace('_', ' ')}</span>
              <input id={'limit-' + field} className="app-input" value={limits[field]} onChange={event => setLimitFields(current => ({ ...current, [field]: event.target.value }))} inputMode="numeric" pattern="[0-9]+" />
            </label>
          ))}
        </div>
        <ActionButton label="Set limits" working={busy === 'Set limits'} disabled={!hasSubject || Object.values(limits).some(value => !/^[0-9]+$/.test(value)) || Boolean(busy)} onClick={() => void run('Set limits', () => setLimits(subjectID.trim(), limits))} />
      </article>}

      {distributorApproval && <article className="surface-card">
        <h3>Verification, update and closure</h3>
        <p className="muted">Verification is the reviewer's manual confirmation. An update resets the subject to unverified. Closure is terminal.</p>
        <label className="app-label" htmlFor="evidence-ref"><span>Verification evidence reference (SHA-256, 64 hex)</span><input id="evidence-ref" className="app-input" value={evidenceRef} onChange={event => setEvidenceRef(event.target.value)} autoComplete="off" /></label>
        <ActionButton label="Verify subject" working={busy === 'Verify subject'} disabled={!hasSubject || !hasEvidenceRef || Boolean(busy)} onClick={() => void run('Verify subject', () => verifySubject(subjectID.trim(), evidenceRef))} />
        <label className="app-label" htmlFor="update-document"><span>New identity document (PNG or JPEG, at most 2 MB)</span><input id="update-document" className="app-input" type="file" accept="image/png,image/jpeg" onChange={event => setUpdateFile(event.target.files?.[0] ?? null)} /></label>
        <label className="app-label" htmlFor="update-dttot"><span>DTTOT result</span><select id="update-dttot" className="app-input" value={updateDttot} onChange={event => setUpdateDttot(event.target.value as DttotResult)}>{dttotResultOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <ActionButton label="Update subject" working={busy === 'Update subject'} disabled={!hasSubject || !updateFile || Boolean(busy)} onClick={() => void run('Update subject', async () => { if (!updateFile) throw new Error('Choose a PNG or JPEG document first.'); return updateSubject(subjectID.trim(), { document: updateFile, dttot_result: updateDttot }) })} />
        <label className="app-label" htmlFor="close-reason"><span>Closure reason</span><select id="close-reason" className="app-input" value={closeReason} onChange={event => setCloseReason(event.target.value as CloseReason)}>{closeReasonOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <ActionButton label="Close subject" working={busy === 'Close subject'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Close subject', () => closeSubject(subjectID.trim(), closeReason))} />
      </article>}

      {distributorRestrictions && <article className="surface-card">
        <h3>Distributor restrictions</h3>
        <label className="app-label" htmlFor="restriction-reason"><span>Reason code</span><select id="restriction-reason" className="app-input" value={reason} onChange={event => setReason(event.target.value as RestrictionReason)}>{restrictionReasonOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <div className="button-row">
          <ActionButton label="Restrict subject" working={busy === 'Restrict subject'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Restrict subject', () => restrictSubject(subjectID.trim(), reason))} />
          <ActionButton label="Request release" working={busy === 'Request release'} disabled={!hasSubject || !authorityRef.trim() || Boolean(busy)} onClick={() => void run('Request release', () => requestSubjectRelease(subjectID.trim(), authorityRef.trim()))} />
          <ActionButton label="Approve release" working={busy === 'Approve release'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Approve release', () => approveSubjectRelease(subjectID.trim()))} />
        </div>
        <label className="app-label" htmlFor="authority-ref"><span>Release evidence reference (SHA-256)</span><input id="authority-ref" className="app-input" value={authorityRef} onChange={event => setAuthorityRef(event.target.value)} autoComplete="off" /></label>
      </article>}

      {distributorFunding && <article className="surface-card">
        <h3>Distributor reserve and float</h3>
        <p className="muted">A Distributor converts its reserve into retail float, then funds approved wallets.</p>
        <label className="app-label" htmlFor="distributor-id"><span>Distributor ID</span><input id="distributor-id" className="app-input" value={distributorID} onChange={event => setDistributorID(event.target.value)} autoComplete="off" /></label>
        {amountField}
        <div className="button-row">
          {distributorRoles && <ActionButton label="Convert to retail float" working={busy === 'Convert to retail float'} disabled={!distributorID.trim() || !hasAmount || Boolean(busy)} onClick={() => void run('Convert to retail float', () => convertToRetail({ distributor_id: distributorID.trim(), amount }, retryKey('conversion')), 'conversion')} />}
          {distributorRoles && <ActionButton label="Wallet funding" working={busy === 'Wallet funding'} disabled={!hasSubject || !distributorID.trim() || !hasAmount || Boolean(busy)} onClick={() => void run('Wallet funding', () => fundWallet({ subject_id: subjectID.trim(), distributor_id: distributorID.trim(), amount }, retryKey('funding')), 'funding')} />}
        </div>
      </article>}

      {validatorAudit && <article className="surface-card">
        <h3>Subject record</h3>
        <p className="muted">The Auditor can read subject records and cannot change them.</p>
        {readSubject}
              </article>}

      {complianceView && <article className="surface-card">
        <h3>Monitoring alerts</h3>
        <p className="muted">Alerts are for compliance review only. Confirming records an LTKM draft and revokes the low-risk flag. The customer is not notified.</p>
        <ActionButton label="Load alerts" working={busy === 'Load alerts'} disabled={Boolean(busy)} onClick={() => void run('Load alerts', async () => { const rows = await getMonitoringAlerts(); setAlerts(rows); return rows })} />
        {alerts && <div className="table-shell"><table className="data-table">
          <thead><tr><th scope="col">Alert</th><th scope="col">Subject</th><th scope="col">Rule</th><th scope="col">Detail</th><th scope="col">Status</th><th scope="col">Created</th>{distributorRoles && <th scope="col">Action</th>}</tr></thead>
          <tbody>{alerts.map(alert => <tr key={alert.alert_id}>
            <td>{alert.alert_id}</td><td>{alert.subject_id}</td><td>{alert.rule}</td><td>{alert.detail}</td><td>{alert.status}</td><td>{alert.created_at}</td>
            {distributorRoles && <td>{alert.status === 'open' && <ActionButton label={'Confirm alert ' + alert.alert_id} working={busy === 'Confirm alert ' + alert.alert_id} disabled={Boolean(busy)} onClick={() => void run('Confirm alert ' + alert.alert_id, async () => { const response = await confirmMonitoringAlert(alert.alert_id); setAlerts(await getMonitoringAlerts()); return response })} />}</td>}
          </tr>)}</tbody>
        </table></div>}
        {distributorRoles && <ActionButton label="Revoke low-risk" working={busy === 'Revoke low-risk'} disabled={!hasSubject || Boolean(busy)} onClick={() => void run('Revoke low-risk', () => revokeLowRisk(subjectID.trim()))} />}
      </article>}

      {complianceView && !distributorRoles && <article className="surface-card">
        <h3>Sederhana register</h3>
        <p className="muted">Active low-risk subjects with the reviewer's reason.</p>
        <ActionButton label="Load register" working={busy === 'Load register'} disabled={Boolean(busy)} onClick={() => void run('Load register', async () => { const rows = await getSederhanaRegister(); setRegister(rows); return rows })} />
        {register && <div className="table-shell"><table className="data-table">
          <thead><tr><th scope="col">Subject</th><th scope="col">Low-risk reason</th><th scope="col">Approved</th></tr></thead>
          <tbody>{register.map(row => <tr key={row.subject_id}><td>{row.subject_id}</td><td>{row.low_risk_reason}</td><td>{row.approved_at}</td></tr>)}</tbody>
        </table></div>}
      </article>}

      {centralCeilings && <article className="surface-card">
        <h3>CDD ceilings</h3>
        <p className="muted">Holdings ceilings per verification state, in integer rupiah strings.</p>
        <div className="panel-grid">
          {(['unverified_holdings', 'verified_holdings'] as const).map(field => (
            <label className="app-label" htmlFor={'ceiling-' + field} key={field}>
              <span>{field === 'unverified_holdings' ? 'Unverified holdings' : 'Verified holdings'}</span>
              <input id={'ceiling-' + field} className="app-input" value={ceilings[field]} onChange={event => setCeilings(current => ({ ...current, [field]: event.target.value }))} inputMode="numeric" pattern="[0-9]+" />
            </label>
          ))}
        </div>
        <div className="button-row">
          <ActionButton label="Load ceilings" working={busy === 'Load ceilings'} disabled={Boolean(busy)} onClick={() => void run('Load ceilings', async () => { const current = await getCddCeilings(); setCeilings(current); return current })} />
          <ActionButton label="Set ceilings" working={busy === 'Set ceilings'} disabled={Object.values(ceilings).some(value => !/^[1-9][0-9]*$/.test(value)) || Boolean(busy)} onClick={() => void run('Set ceilings', () => setCddCeilings(ceilings))} />
        </div>
      </article>}

      {centralMonetary && <article className="surface-card">
        <h3>Issuance and redemption</h3>
        <p className="muted">Initialize monetary state once, register a Distributor, then issue to its reserve.</p>
        <div className="button-row"><ActionButton label="Initialize monetary state" working={busy === 'Initialize monetary state'} disabled={Boolean(busy)} onClick={() => void run('Initialize monetary state', initializeMonetary)} /></div>
        <label className="app-label" htmlFor="central-distributor"><span>Distributor ID</span><input id="central-distributor" className="app-input" value={distributorID} onChange={event => setDistributorID(event.target.value)} autoComplete="off" /></label>
        <div className="button-row"><ActionButton label="Register Distributor" working={busy === 'Register Distributor'} disabled={!distributorID.trim() || Boolean(busy)} onClick={() => void run('Register Distributor', () => registerDistributor({ distributor_id: distributorID.trim() }))} /></div>
        {amountField}
        <div className="button-row">
          <ActionButton label="Issuance" working={busy === 'Issuance'} disabled={!distributorID.trim() || !hasAmount || Boolean(busy)} onClick={() => void run('Issuance', async () => { const done = await issueRupiah({ distributor_id: distributorID.trim(), amount }, retryKey('issuance')); setSupplyVersion(version => version + 1); return { ...done, distributor_id: distributorID.trim(), amount } }, 'issuance')} />
          <ActionButton label="Redemption" working={busy === 'Redemption'} disabled={!distributorID.trim() || !hasAmount || Boolean(busy)} onClick={() => void run('Redemption', async () => { const done = await redeemReserve({ distributor_id: distributorID.trim(), amount }, retryKey('redeem')); setSupplyVersion(version => version + 1); return { ...done, distributor_id: distributorID.trim(), amount } }, 'redeem')} />
        </div>
      </article>}

      {centralMonetary && <SupplyPanel distributorID={distributorID} refreshKey={supplyVersion} />}

      {centralStaff && <article className="surface-card">
        <h3>Staff identities</h3>
        <p className="muted">Maker-checker roles for compliance staff. Use the 64-character client ID of the staff member.</p>
        <label className="app-label" htmlFor="staff-client-id">
          <span>Staff client ID</span>
          <input id="staff-client-id" className="app-input" value={staffClientID} onChange={event => setStaffClientID(event.target.value)} autoComplete="off" />
        </label>
        <label className="app-label" htmlFor="staff-role">
          <span>Role</span>
          <select id="staff-role" className="app-input" value={staffRole} onChange={event => setStaffRoleChoice(event.target.value as StaffRole)}>
            <option value="kyc_reviewer">KYC reviewer</option>
            <option value="compliance_officer">Compliance officer</option>
          </select>
        </label>
        <div className="button-row">
          <ActionButton label="Create staff" working={busy === 'Create staff'} disabled={!hasStaffClient || Boolean(busy)} onClick={() => void run('Create staff', () => createStaff(staffClientID.trim()))} />
          <ActionButton label="Protect staff" working={busy === 'Protect staff'} disabled={!hasStaffClient || Boolean(busy)} onClick={() => void run('Protect staff', () => protectStaff(staffClientID.trim()))} />
          <ActionButton label="Set role" working={busy === 'Set role'} disabled={!hasStaffClient || Boolean(busy)} onClick={() => void run('Set role', () => setStaffRole(staffClientID.trim(), staffRole))} />
        </div>
      </article>}

      {notice && <div className="banner success" role="status">{notice}</div>}
      {error && <div className="banner error" role="alert">{error}</div>}
      {result !== null && <ResultCard outcome={result} />}
    </div>
  )
}
