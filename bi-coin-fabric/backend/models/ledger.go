package models

import "time"

type RestrictionReason string

const (
	RestrictionReasonDTTOT          RestrictionReason = "dttot"
	RestrictionReasonAuthorityOrder RestrictionReason = "authority_order"
	RestrictionReasonInternalReview RestrictionReason = "internal_review"
)

func (reason RestrictionReason) Valid() bool {
	switch reason {
	case RestrictionReasonDTTOT, RestrictionReasonAuthorityOrder, RestrictionReasonInternalReview:
		return true
	default:
		return false
	}
}

// DttotResult is the reviewer's manual DTTOT list match recorded in CDD Sederhana.
type DttotResult string

const (
	DttotNotListed DttotResult = "not_listed"
	DttotListed    DttotResult = "listed"
)

func (result DttotResult) Valid() bool {
	return result == DttotNotListed || result == DttotListed
}

// CloseReason is why a relationship was closed (guideline Bab 8).
type CloseReason string

const (
	CloseDataMissing      CloseReason = "data_missing"
	CloseFictitious       CloseReason = "fictitious"
	CloseIdentityDoubtful CloseReason = "identity_doubtful"
	CloseCustomerRequest  CloseReason = "customer_request"
)

func (reason CloseReason) Valid() bool {
	switch reason {
	case CloseDataMissing, CloseFictitious, CloseIdentityDoubtful, CloseCustomerRequest:
		return true
	default:
		return false
	}
}

// SederhanaRegisterEntry is one row of the register of CDD Sederhana users with the reason (guideline Bab 7).
type SederhanaRegisterEntry struct {
	SubjectID     string    `json:"subject_id"`
	LowRiskReason string    `json:"low_risk_reason"`
	ApprovedAt    time.Time `json:"approved_at"`
}

// MonitoringAlert is a rule hit for compliance review. It is not a finding of suspicion.
type MonitoringAlert struct {
	AlertID   string    `json:"alert_id"`
	SubjectID string    `json:"subject_id"`
	Rule      string    `json:"rule"`
	Detail    string    `json:"detail"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}
