package services

import (
	"context"
	"crypto"
	"crypto/x509"
	"encoding/pem"
	"fmt"
	"net"
	"os"
	"sort"
	"strings"

	"github.com/hyperledger/fabric-gateway/pkg/client"
	"github.com/hyperledger/fabric-gateway/pkg/identity"
	"github.com/mfachrizalg/bi-coin-retail-cbdc/backend/config"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials"
)

const (
	monetaryChaincode = "rupiah-monetary"
	controlsChaincode = "rupiah-controls"
	paymentsChaincode = "rupiah-payments"
)

type FabricContract interface {
	Submit(transactionName string, options ...client.ProposalOption) ([]byte, error)
	EvaluateTransaction(name string, args ...string) ([]byte, error)
}

type LedgerService struct {
	identities map[string]config.FabricIdentity
	contracts  map[string]map[string]FabricContract
	networks   map[string]*client.Network
	closers    []func() error
}

func NewLedgerService(cfg *config.Config) (*LedgerService, error) {
	if strings.TrimSpace(cfg.FabricIdentitiesJSON) == "" {
		return nil, nil
	}
	identities, err := cfg.ParseFabricIdentities()
	if err != nil {
		return nil, err
	}
	service := &LedgerService{
		identities: identities,
		contracts:  make(map[string]map[string]FabricContract, len(identities)),
		networks:   make(map[string]*client.Network, len(identities)),
	}
	for username, fabricIdentity := range identities {
		network, contracts, closeFn, err := connectContracts(fabricIdentity, cfg.ChannelName)
		if err != nil {
			_ = service.Close()
			return nil, fmt.Errorf("Fabric identity %s: %w", username, err)
		}
		service.contracts[username] = contracts
		service.networks[username] = network
		service.closers = append(service.closers, closeFn)
	}
	return service, nil
}

func connectContracts(fabricIdentity config.FabricIdentity, channelName string) (*client.Network, map[string]FabricContract, func() error, error) {
	gatewayConfig := config.FabricGateway{
		MSPID:        fabricIdentity.MSPID,
		PeerEndpoint: fabricIdentity.PeerEndpoint,
		GatewayPeer:  fabricIdentity.GatewayPeer,
		CertPath:     fabricIdentity.CertPath,
		KeyPath:      fabricIdentity.KeyPath,
		TLSCertPath:  fabricIdentity.TLSCertPath,
	}
	creds, err := credentials.NewClientTLSFromFile(gatewayConfig.TLSCertPath, gatewayTLSServerName(gatewayConfig.GatewayPeer))
	if err != nil {
		return nil, nil, nil, fmt.Errorf("tls creds: %w", err)
	}
	clientConn, err := grpc.NewClient(gatewayConfig.PeerEndpoint, grpc.WithTransportCredentials(creds))
	if err != nil {
		return nil, nil, nil, fmt.Errorf("grpc tls dial: %w", err)
	}
	id, err := loadIdentity(gatewayConfig)
	if err != nil {
		_ = clientConn.Close()
		return nil, nil, nil, fmt.Errorf("identity: %w", err)
	}
	sign, err := loadSigner(gatewayConfig.KeyPath)
	if err != nil {
		_ = clientConn.Close()
		return nil, nil, nil, fmt.Errorf("signer: %w", err)
	}
	gw, err := client.Connect(id, client.WithSign(sign), client.WithClientConnection(clientConn))
	if err != nil {
		_ = clientConn.Close()
		return nil, nil, nil, fmt.Errorf("gateway connect: %w", err)
	}
	network := gw.GetNetwork(channelName)
	contracts := map[string]FabricContract{
		monetaryChaincode: network.GetContract(monetaryChaincode),
		controlsChaincode: network.GetContract(controlsChaincode),
		paymentsChaincode: network.GetContract(paymentsChaincode),
	}
	return network, contracts, func() error {
		gw.Close()
		return clientConn.Close()
	}, nil
}

func loadSigner(keyPath string) (identity.Sign, error) {
	keyPEM, err := os.ReadFile(keyPath)
	if err != nil {
		return nil, fmt.Errorf("read key: %w", err)
	}
	block, _ := pem.Decode(keyPEM)
	if block == nil {
		return nil, fmt.Errorf("failed to decode key PEM")
	}
	var parsed any
	switch block.Type {
	case "PRIVATE KEY":
		parsed, err = x509.ParsePKCS8PrivateKey(block.Bytes)
	case "EC PRIVATE KEY":
		parsed, err = x509.ParseECPrivateKey(block.Bytes)
	case "RSA PRIVATE KEY":
		parsed, err = x509.ParsePKCS1PrivateKey(block.Bytes)
	default:
		return nil, fmt.Errorf("unsupported private key type %q", block.Type)
	}
	if err != nil {
		return nil, fmt.Errorf("parse private key: %w", err)
	}
	signer, ok := parsed.(crypto.Signer)
	if !ok {
		return nil, fmt.Errorf("private key does not implement crypto.Signer")
	}
	return identity.NewPrivateKeySign(signer)
}

func (s *LedgerService) IdentityMSP(username string) (string, error) {
	identity, ok := s.identities[username]
	if !ok {
		return "", Forbidden("Fabric identity is not configured")
	}
	return identity.MSPID, nil
}

func (s *LedgerService) Submit(username string, expectedMSP string, chaincode string, transaction string, args ...string) ([]byte, error) {
	return s.SubmitWithTransient(username, expectedMSP, chaincode, transaction, nil, args...)
}

// SubmitWithTransient sends CDD contents in the transient map, so they stay out of the proposal arguments (D8).
func (s *LedgerService) SubmitWithTransient(username string, expectedMSP string, chaincode string, transaction string, transient map[string][]byte, args ...string) ([]byte, error) {
	contract, err := s.resolveContract(username, expectedMSP, chaincode)
	if err != nil {
		return nil, err
	}
	options := []client.ProposalOption{client.WithArguments(args...)}
	if transient != nil {
		options = append(options, client.WithTransient(transient))
	}
	result, err := contract.Submit(transaction, options...)
	if err != nil {
		return nil, ledgerError("ledger transaction failed", err)
	}
	return result, nil
}

// UsernameForMSP returns the first configured identity of an organization by username, so the choice is stable.
func (s *LedgerService) UsernameForMSP(mspID string) (string, bool) {
	var usernames []string
	for username, identity := range s.identities {
		if identity.MSPID == mspID {
			usernames = append(usernames, username)
		}
	}
	if len(usernames) == 0 {
		return "", false
	}
	sort.Strings(usernames)
	return usernames[0], true
}

// ChaincodeEvents streams the committed events of one chaincode through the identity's gateway connection.
// The channel closes when the stream ends or ctx is cancelled.
func (s *LedgerService) ChaincodeEvents(ctx context.Context, username string, chaincode string, options ...client.ChaincodeEventsOption) (<-chan *client.ChaincodeEvent, error) {
	network := s.networks[username]
	if network == nil {
		return nil, Forbidden("Fabric identity is not configured")
	}
	return network.ChaincodeEvents(ctx, chaincode, options...)
}

func (s *LedgerService) Evaluate(username string, expectedMSP string, chaincode string, transaction string, args ...string) ([]byte, error) {
	contract, err := s.resolveContract(username, expectedMSP, chaincode)
	if err != nil {
		return nil, err
	}
	result, err := contract.EvaluateTransaction(transaction, args...)
	if err != nil {
		return nil, ledgerError("ledger query failed", err)
	}
	return result, nil
}

func (s *LedgerService) resolveContract(username string, expectedMSP string, chaincode string) (FabricContract, error) {
	if s == nil {
		return nil, Internal("ledger is not configured", nil)
	}
	identity, ok := s.identities[username]
	if !ok {
		return nil, Forbidden("Fabric identity is not configured")
	}
	if identity.MSPID != expectedMSP {
		return nil, Forbidden("Fabric identity does not match the required organization")
	}
	byChaincode := s.contracts[username]
	contract := byChaincode[chaincode]
	if contract == nil {
		return nil, Internal("chaincode is not configured", nil)
	}
	return contract, nil
}

func (s *LedgerService) Close() error {
	if s == nil {
		return nil
	}
	var first error
	for _, closeFn := range s.closers {
		if err := closeFn(); err != nil && first == nil {
			first = err
		}
	}
	s.closers = nil
	return first
}

func gatewayTLSServerName(gatewayPeer string) string {
	host, _, err := net.SplitHostPort(gatewayPeer)
	if err != nil {
		return gatewayPeer
	}
	return host
}

func loadIdentity(gateway config.FabricGateway) (*identity.X509Identity, error) {
	certPEM, err := os.ReadFile(gateway.CertPath)
	if err != nil {
		return nil, fmt.Errorf("read cert: %w", err)
	}
	block, _ := pem.Decode(certPEM)
	if block == nil {
		return nil, fmt.Errorf("failed to decode cert PEM")
	}
	cert, err := x509.ParseCertificate(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("parse cert: %w", err)
	}
	return identity.NewX509Identity(gateway.MSPID, cert)
}
