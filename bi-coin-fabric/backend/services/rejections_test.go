package services

import (
	"errors"
	"net/http"
	"strings"
	"testing"

	"github.com/hyperledger/fabric-gateway/pkg/client"
	"github.com/hyperledger/fabric-protos-go-apiv2/gateway"
	"github.com/mfachrizalg/bi-coin-retail-cbdc/backend/config"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

// endorseFailure builds the Gateway error of an endorse failure: the chaincode text is only in the details.
func endorseFailure(t *testing.T, chaincodeText string) error {
	t.Helper()
	st, err := status.New(codes.Aborted, "failed to endorse transaction, see attached details for more info").
		WithDetails(&gateway.ErrorDetail{
			Address: "peer0.distributor.bi-coin:7051",
			MspId:   "DistributorMSP",
			Message: "chaincode response 500, " + chaincodeText,
		})
	if err != nil {
		t.Fatalf("build status details: %v", err)
	}
	return st.Err()
}

// evaluateFailure builds the Gateway error of a query failure: the chaincode text is in the status message.
func evaluateFailure(chaincodeText string) error {
	return status.Error(codes.Unknown, "evaluate call to endorser returned error: chaincode response 500, "+chaincodeText)
}

func TestLedgerError(t *testing.T) {
	tests := []struct {
		name          string
		chaincodeText string
		want          string
	}{
		{"payee refusal stays opaque", "transfer not permitted", "Transfer not permitted."},
		{"per-transaction limit", "amount exceeds per-transaction limit", "The amount exceeds the per-transaction limit."},
		{"daily limit", "daily payment limit exceeded", "The amount would exceed the daily payment limit."},
		{"monthly limit", "monthly payment limit exceeded", "The amount would exceed the monthly payment limit."},
		{"recipient holdings limit", "recipient holdings limit exceeded", "The amount would exceed the holdings limit of the subject."},
		{"holdings above CDD ceiling", "holdings exceed the verified CDD ceiling", "The holdings limit exceeds the CDD ceiling."},
		{"insufficient balance", "insufficient balance", "The balance is insufficient."},
		{"restricted payer hides its identifier", "subject 3f9a is not eligible to pay", "The subject is not eligible to pay. It may be restricted or not active."},
		{"funding not eligible", "subject is not eligible for funding", "The subject is not eligible for funding."},
		{"wallet not eligible", "subject is not eligible to open a wallet", "The subject is not eligible to open a wallet."},
		{"approval not eligible", "subject is not eligible for approval", "The subject is not eligible for approval."},
		{"ceilings unset", "cdd ceilings are not set", "CDD ceilings are not set. Bank Indonesia must set them first."},
		{"ceilings order", "ceilings must be positive and unverified <= verified", "Ceilings must be positive, and the unverified ceiling must not exceed the verified ceiling."},
		{"limits order", "limits must be positive and ordered per-transaction <= daily <= monthly", "Limits must be positive and ordered per-transaction, daily, monthly."},
		{"no active limits", "subject has no active payment limits", "The subject has no active payment limits."},
		{"limits on closed subject", "limits can only be set for a pending or active subject", "Limits can only be set for a pending or active subject."},
		{"not awaiting protection", "subject is not awaiting protection", "The subject is not awaiting protection."},
		{"not awaiting review", "subject is not awaiting review", "The subject is not awaiting review."},
		{"not active", "subject is not active", "The subject is not active."},
		{"not restricted", "subject is not restricted", "The subject is not restricted."},
		{"already verified", "subject is already verified", "The subject is already verified."},
		{"unsupported staff role", "unsupported staff role", "The staff role is not supported."},
		{"staff not registered", "staff identity is not registered", "The staff identity is not registered."},
		{"staff lacks role", "staff identity lacks role kyc_reviewer", "The staff identity does not have the required role."},
		{"staff not protected", "staff identity is not protected", "The staff identity is not protected yet."},
		{"staff already protected", "staff identity is already protected", "The staff identity is already protected."},
		{"staff exists", "staff identity already exists", "The staff identity already exists."},
		{"wallet exists", "wallet already exists", "The wallet already exists."},
		{"monetary state initialized", "monetary state already initialized", "Monetary state is already initialized."},
		{"distributor registered", "distributor retail-bank already registered", "The distributor is already registered."},
		{"subject exists", "subject 3f9a already exists", "The subject already exists."},
	}
	forms := []struct {
		name  string
		build func(t *testing.T, chaincodeText string) error
	}{
		{"endorse detail", endorseFailure},
		{"evaluate message", func(_ *testing.T, chaincodeText string) error { return evaluateFailure(chaincodeText) }},
	}
	for _, form := range forms {
		for _, tt := range tests {
			t.Run(form.name+"/"+tt.name, func(t *testing.T) {
				t.Parallel()
				err := ledgerError("ledger transaction failed", form.build(t, tt.chaincodeText))

				var appErr *AppError
				if !errors.As(err, &appErr) {
					t.Fatalf("error = %v, want *AppError", err)
				}
				if appErr.Status != http.StatusUnprocessableEntity {
					t.Errorf("status = %d, want %d", appErr.Status, http.StatusUnprocessableEntity)
				}
				if appErr.Message != tt.want {
					t.Errorf("message = %q, want %q", appErr.Message, tt.want)
				}
			})
		}
	}
}

func TestLedgerError_UnknownFailureStaysInternal(t *testing.T) {
	tests := []struct {
		name    string
		err     error
		wantLog string
	}{
		{"unmapped chaincode text", endorseFailure(t, "effective control record is not protected"), "effective control record is not protected"},
		{"unmapped evaluate text", evaluateFailure("state not found"), "state not found"},
		{"transport failure", status.Error(codes.Unavailable, "connection refused"), ""},
		{"plain error", errors.New("boom"), ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			err := ledgerError("ledger transaction failed", tt.err)

			var appErr *AppError
			if !errors.As(err, &appErr) {
				t.Fatalf("error = %v, want *AppError", err)
			}
			if appErr.Status != http.StatusInternalServerError {
				t.Errorf("status = %d, want %d", appErr.Status, http.StatusInternalServerError)
			}
			if appErr.Message != "ledger transaction failed" {
				t.Errorf("message = %q, want the generic text", appErr.Message)
			}
			if !errors.Is(err, tt.err) {
				t.Errorf("cause lost: errors.Is(%v, %v) = false", err, tt.err)
			}
			if tt.wantLog != "" && !strings.Contains(appErr.Cause.Error(), tt.wantLog) {
				t.Errorf("log error = %q, want it to contain %q", appErr.Cause, tt.wantLog)
			}
		})
	}
}

type failingContract struct {
	err error
}

func (c failingContract) Submit(string, ...client.ProposalOption) ([]byte, error) {
	return nil, c.err
}

func (c failingContract) EvaluateTransaction(string, ...string) ([]byte, error) {
	return nil, c.err
}

func TestLedgerService_MapsRejectionsOnSubmitAndEvaluate(t *testing.T) {
	service := &LedgerService{
		identities: map[string]config.FabricIdentity{"payer": {MSPID: "EndUserMSP"}},
		contracts: map[string]map[string]FabricContract{
			"payer": {paymentsChaincode: failingContract{err: endorseFailure(t, "amount exceeds per-transaction limit")}},
		},
	}

	_, submitErr := service.Submit("payer", "EndUserMSP", paymentsChaincode, "Transfer", "a", "b", "1")
	_, evaluateErr := service.Evaluate("payer", "EndUserMSP", paymentsChaincode, "GetBalance", "a")

	for name, err := range map[string]error{"submit": submitErr, "evaluate": evaluateErr} {
		var appErr *AppError
		if !errors.As(err, &appErr) || appErr.Status != http.StatusUnprocessableEntity {
			t.Errorf("%s error = %v, want a 422 AppError", name, err)
		}
	}
}
