import { useEffect, useState } from 'react'
import { getErrorMessage, getReserve, getRetailFloat, getRetailSupply, getTotalSupply, getWholesaleSupply } from '../lib/api'
import { formatRupiah } from './ResultCard'

interface Row {
  label: string
  value: string
}

// Read-only supply, reserve and float figures. The parent bumps refreshKey after an issuance or redemption.
export default function SupplyPanel({ distributorID, refreshKey }: { distributorID: string; refreshKey: number }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const distributor = distributorID.trim()
      const [wholesale, retail, total, reserve, floatAmount] = await Promise.all([
        getWholesaleSupply(),
        getRetailSupply(),
        getTotalSupply(),
        distributor ? getReserve(distributor) : Promise.resolve(''),
        distributor ? getRetailFloat(distributor) : Promise.resolve(''),
      ])
      const next: Row[] = [
        { label: 'Wholesale supply (w-Rupiah Digital)', value: wholesale },
        { label: 'Retail supply (r-Rupiah Digital)', value: retail },
        { label: 'Total supply', value: total },
      ]
      if (distributor) {
        next.push({ label: `Distributor reserve (${distributor})`, value: reserve })
        next.push({ label: `Retail float (${distributor})`, value: floatAmount })
      }
      setRows(next)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [refreshKey])

  return (
    <article className="surface-card" aria-label="Supply and reserve">
      <h3>Supply and reserve</h3>
      <p className="muted">Read-only figures from the ledger for the Distributor ID below.</p>
      {error && <div className="banner error" role="alert">{error}</div>}
      {rows && <div className="table-shell"><table className="data-table">
        <thead><tr><th scope="col">Figure</th><th scope="col">Amount</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.label}><td>{row.label}</td><td>{formatRupiah(row.value)}</td></tr>)}</tbody>
      </table></div>}
      <button type="button" className="secondary-button" disabled={loading} onClick={() => void load()}>{loading ? 'Working…' : 'Refresh supply'}</button>
    </article>
  )
}
