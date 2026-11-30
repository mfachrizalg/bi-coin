package services

import (
	"fmt"
	"strings"

	"github.com/hyperledger/fabric-protos-go-apiv2/gateway"
	"google.golang.org/grpc/status"
)

// rejections lists the chaincode business rejections the API passes on as HTTP 422.
// Each client text is fixed here, so no chaincode wording, identifier, or peer detail reaches the client.
// A payee refusal stays one opaque text for every reason (ADR 0019).
// Entries are matched in order, so a specific text comes before a general one.
var rejections = []struct {
	chaincodeText string
	clientText    string
}{
	{"transfer not permitted", "Transfer not permitted."},
	{"amount exceeds per-transaction limit", "The amount exceeds the per-transaction limit."},
	{"daily payment limit exceeded", "The amount would exceed the daily payment limit."},
	{"monthly payment limit exceeded", "The amount would exceed the monthly payment limit."},
	{"recipient holdings limit exceeded", "The amount would exceed the holdings limit of the subject."},
	{"holdings exceed the verified cdd ceiling", "The holdings limit exceeds the CDD ceiling."},
	{"insufficient balance", "The balance is insufficient."},
	{"is not eligible to pay", "The subject is not eligible to pay. It may be restricted or not active."},
	{"is not eligible for funding", "The subject is not eligible for funding."},
	{"is not eligible to open a wallet", "The subject is not eligible to open a wallet."},
	{"is not eligible for approval", "The subject is not eligible for approval."},
	{"cdd ceilings are not set", "CDD ceilings are not set. Bank Indonesia must set them first."},
	{"ceilings must be positive and unverified <= verified", "Ceilings must be positive, and the unverified ceiling must not exceed the verified ceiling."},
	{"limits must be positive and ordered", "Limits must be positive and ordered per-transaction, daily, monthly."},
	{"subject has no active payment limits", "The subject has no active payment limits."},
	{"limits can only be set for a pending or active subject", "Limits can only be set for a pending or active subject."},
	{"subject is not awaiting protection", "The subject is not awaiting protection."},
	{"subject is not awaiting review", "The subject is not awaiting review."},
	{"subject is not active", "The subject is not active."},
	{"subject is not restricted", "The subject is not restricted."},
	{"subject is already verified", "The subject is already verified."},
	{"unsupported staff role", "The staff role is not supported."},
	{"staff identity is not registered", "The staff identity is not registered."},
	{"staff identity lacks role", "The staff identity does not have the required role."},
	{"staff identity is not protected", "The staff identity is not protected yet."},
	{"staff identity is already protected", "The staff identity is already protected."},
	{"staff identity already exists", "The staff identity already exists."},
	{"wallet already exists", "The wallet already exists."},
	{"monetary state already initialized", "Monetary state is already initialized."},
	{"already registered", "The distributor is already registered."},
	{"already exists", "The subject already exists."},
}

// ledgerError maps a failed Gateway call to an API error.
// A known chaincode rejection becomes a 422 with its fixed text. Any other failure stays a 500.
func ledgerError(operation string, err error) error {
	text := gatewayMessages(err)
	for _, rejection := range rejections {
		if strings.Contains(text, rejection.chaincodeText) {
			return InvalidInput(rejection.clientText)
		}
	}
	// The Gateway status alone says "see attached details", so the log gets the endorser text too.
	return Internal(operation, fmt.Errorf("%w (%s)", err, strings.ReplaceAll(text, "\n", "; ")))
}

// gatewayMessages returns the lowercase status message and every endorser detail of a Gateway error.
// The chaincode text is in the detail of an endorse failure and in the message of an evaluate failure.
func gatewayMessages(err error) string {
	st := status.Convert(err)
	parts := []string{st.Message()}
	for _, detail := range st.Details() {
		if endorser, ok := detail.(*gateway.ErrorDetail); ok {
			parts = append(parts, endorser.GetMessage())
		}
	}
	return strings.ToLower(strings.Join(parts, "\n"))
}
