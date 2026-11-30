import { expect, test, type Browser, type Page } from '@playwright/test'

// The five-step supervisor demo, driven through the UI against the live stack. Set E2E_DEMO=1.
// Needs the logins of backend/.env.example (password is "<login>-password"), the staff identities
// and the Distributor "retail-bank" on the ledger. Each run onboards two new synthetic subjects
// and issues a small amount, so it adds state to a kept ledger.

type Login = 'bank-indonesia' | 'kyc-reviewer' | 'compliance-officer' | 'auditor' | 'customer-a' | 'customer-b'

const enabled = process.env.E2E_DEMO === '1'
const slow = { timeout: 60_000 }
const evidenceRef = 'cd'.repeat(32)
const limits = { per_transaction: '1000', daily: '5000', monthly: '20000', holdings: '5000' }
const issued = 10_000
// Set by the onboarding test: the backend generates the subject IDs.
const subject = { payer: '', payee: '' }

// 1x1 PNG: the onboarding form requires a PNG or JPEG identity document.
const identityPNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

async function as(browser: Browser, login: Login, run: (page: Page) => Promise<void>) {
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    await page.goto('/')
    await page.getByLabel('Username').fill(login)
    await page.getByLabel('Password').fill(`${login}-password`)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible(slow)
    await run(page)
  } finally {
    await context.close()
  }
}

const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true }).click()
const workspace = (page: Page) => page.locator('#main-content')

// The nav tab "Pay" and the action "Pay" share a name, so actions are scoped to the workspace.
async function act(page: Page, button: string, done = `${button} completed.`) {
  await workspace(page).getByRole('button', { name: button, exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: done })).toBeVisible(slow)
}

function subjectField(page: Page, label: string) {
  return page.getByLabel('Subject status').locator('div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd')
}

async function onboard(page: Page, tag: string) {
  await page.locator('#legal-name').fill(`Demo Customer ${tag}`)
  await page.locator('#address').fill('Jl. Contoh 1, Sleman')
  await page.locator('#birth-place').fill('Sleman')
  await page.locator('#birth-date').fill('2000-01-02')
  await page.locator('#document-number').fill(`demo-doc-${tag}-${Date.now()}`)
  await page.locator('#document').setInputFiles({ name: 'identity.png', mimeType: 'image/png', buffer: identityPNG })
  await act(page, 'Create pending subject')
  await expect(workspace(page).getByRole('region', { name: 'Subject created' })).toBeVisible(slow)
  return page.locator('#subject-id').inputValue()
}

async function approve(page: Page, subjectID: string) {
  await page.locator('#subject-id').fill(subjectID)
  await act(page, 'Protect subject')
  for (const [field, value] of Object.entries(limits)) await page.locator(`#limit-${field}`).fill(value)
  await act(page, 'Set limits')
  await act(page, 'Record review')
  await act(page, 'Apply decision')
  await page.locator('#evidence-ref').fill(evidenceRef)
  await act(page, 'Verify subject')
  await act(page, 'Read subject')
  await expect(subjectField(page, 'Status')).toHaveText('active', slow)
  await expect(subjectField(page, 'Verified')).toHaveText('yes', slow)
}

test.describe('supervisor demo path', () => {
  test.skip(!enabled, 'set E2E_DEMO=1 with the bi-coin network and backend up')
  test.describe.configure({ mode: 'serial', timeout: 240_000 })

  test('1. Bank Indonesia sets the ceilings and issues to the Distributor', async ({ browser }) => {
    await as(browser, 'bank-indonesia', async page => {
      await tab(page, 'CDD ceilings')
      await act(page, 'Load ceilings')
      await page.locator('#ceiling-unverified_holdings').fill('2000000')
      await page.locator('#ceiling-verified_holdings').fill('20000000')
      await act(page, 'Set ceilings')

      await tab(page, 'Monetary operations')
      const supply = page.getByLabel('Supply and reserve')
      const wholesale = async () => Number((await supply.getByRole('row', { name: /Wholesale supply/ }).getByRole('cell').nth(1).innerText()).replace(/\D/g, ''))
      const before = await wholesale()
      await page.locator('#amount').fill(String(issued))
      await act(page, 'Issuance')
      await expect(workspace(page).getByRole('region', { name: 'Issuance' })).toContainText('Issued')
      await expect.poll(wholesale, slow).toBe(before + issued)
    })
  })

  test('2a. Both customers submit their details', async ({ browser }) => {
    await as(browser, 'customer-a', async page => { subject.payer = await onboard(page, 'A') })
    await as(browser, 'customer-b', async page => { subject.payee = await onboard(page, 'B') })
    expect(subject.payer).toMatch(/^[0-9a-f]+$/)
    expect(subject.payee).toMatch(/^[0-9a-f]+$/)
    expect(subject.payer).not.toBe(subject.payee)
  })

  test('2b. The KYC reviewer approves both customers', async ({ browser }) => {
    await as(browser, 'kyc-reviewer', async page => {
      await approve(page, subject.payer)
      await approve(page, subject.payee)
    })
  })

  test('2c. Both customers open a wallet', async ({ browser }) => {
    for (const [login, id] of [['customer-a', subject.payer], ['customer-b', subject.payee]] as const) {
      await as(browser, login, async page => {
        await tab(page, 'Wallet')
        await page.locator('#subject-id').fill(id)
        await act(page, 'Open wallet')
      })
    }
  })

  test('2d. The reviewer converts reserve to float and funds customer-a', async ({ browser }) => {
    await as(browser, 'kyc-reviewer', async page => {
      await tab(page, 'Reserve and float')
      await page.locator('#amount').fill('20000')
      await act(page, 'Convert to retail float')
      await page.locator('#subject-id').fill(subject.payer)
      await page.locator('#amount').fill('3000')
      await act(page, 'Wallet funding')
      await expect(workspace(page).getByRole('region', { name: 'Receipt' })).toContainText('Wallet funded')
    })
  })

  test('3. customer-a pays customer-b, and a payment over the limit is refused', async ({ browser }) => {
    await as(browser, 'customer-a', async page => {
      await tab(page, 'Pay')
      await page.locator('#subject-id').fill(subject.payer)
      await page.locator('#destination-id').fill(subject.payee)
      await page.locator('#amount').fill('500')
      await act(page, 'Pay')
      await expect(workspace(page).getByRole('region', { name: 'Receipt' })).toContainText('Payment sent')

      await page.locator('#amount').fill('2000')
      await workspace(page).getByRole('button', { name: 'Pay', exact: true }).click()
      await expect(page.getByRole('alert')).toContainText('The amount exceeds the per-transaction limit.', slow)

      await tab(page, 'Wallet')
      await act(page, 'Check balance')
      await expect(workspace(page).getByRole('region', { name: 'Balance' })).toContainText('2.500')
    })
  })

  test('4. The compliance officer restricts customer-a and works the alerts', async ({ browser }) => {
    await as(browser, 'compliance-officer', async page => {
      await tab(page, 'Restrictions')
      await page.locator('#subject-id').fill(subject.payer)
      await page.locator('#restriction-reason').selectOption('dttot')
      await act(page, 'Restrict subject')

      await tab(page, 'Compliance')
      await act(page, 'Load alerts')
      // An alert exists only when a monitoring rule fired, so confirm one for this subject if present.
      const confirm = workspace(page).getByRole('row').filter({ hasText: subject.payer }).getByRole('button', { name: /^Confirm alert/ })
      if (await confirm.count() > 0) {
        await confirm.first().click()
        await expect(page.getByRole('status').filter({ hasText: /^Confirm alert .* completed\.$/ })).toBeVisible(slow)
      }
    })
  })

  test('5. The Auditor reads the record and has no write controls', async ({ browser }) => {
    await as(browser, 'auditor', async page => {
      await page.locator('#subject-id').fill(subject.payer)
      await act(page, 'Read subject')
      await expect(subjectField(page, 'Restricted')).toContainText('yes', slow)
      await expect(workspace(page).getByRole('button', { name: /Restrict|Verify|Set limits|Issuance|Pay|Create|Protect|Open wallet/ })).toHaveCount(0)

      await tab(page, 'Compliance')
      await act(page, 'Load alerts')
      await act(page, 'Load register')
      await expect(workspace(page).getByRole('button', { name: /^Confirm alert|Revoke low-risk/ })).toHaveCount(0)
    })
  })
})
