# Thesis and prototype feature boundaries

## Status

Superseded by ADR 0017 and ADR 0020. ADR 0017 removes the wholesale tier this ADR describes. ADR 0020 makes CDD Sederhana a ledger rule inside the thesis acceptance criteria, so the claim below that KYC is outside acceptance no longer holds.


KYC is implementation-only and excluded from thesis acceptance criteria. The canonical model is two-tier: Bank Indonesia issues w-Rupiah Digital directly into Distributor reserves held by Wholesale Banks and Retail Banks. Retail Banks convert those reserves into Retail floats of r-Rupiah Digital and act as Custodians for Retail Customers and Merchants. Observers cannot be Custodians.
