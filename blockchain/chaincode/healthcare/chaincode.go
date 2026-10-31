package main

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// HealthcareContract provides functions for managing medical records, prescriptions,
// lab reports, consent, and dispensing verification metadata on the blockchain.
type HealthcareContract struct {
	contractapi.Contract
}

// RecordMetadata represents the on-chain metadata for any medical artifact
type RecordMetadata struct {
	RecordID      string `json:"recordId"`
	RecordType    string `json:"recordType"` // PRESCRIPTION, LAB_REPORT, CONSULTATION, DISPENSING
	PatientHash   string `json:"patientHash"` // Pseudonymous patient identifier hash
	DocumentHash  string `json:"documentHash"` // SHA-256 hash of canonical document
	IssuingOrgMSP string `json:"issuingOrgMsp"`
	IssuerID      string `json:"issuerId"`
	Timestamp     string `json:"timestamp"`
	Version       int    `json:"version"`
	Status        string `json:"status"` // ACTIVE, SUPERSEDED, REVOKED, DISPENSED
	ExtraMetaJSON string `json:"extraMetaJson"`
}

// ConsentEvent represents a patient consent grant or revocation
type ConsentEvent struct {
	ConsentID   string `json:"consentId"`
	PatientHash string `json:"patientHash"`
	GranteeID   string `json:"granteeId"` // Doctor, Lab, or Pharmacy ID
	Scope       string `json:"scope"`     // ALL, PRESCRIPTIONS, LABS, CONSULTATIONS
	ExpiresAt   string `json:"expiresAt"`
	Status      string `json:"status"`    // ACTIVE, REVOKED, EXPIRED
	Timestamp   string `json:"timestamp"`
}

// AccessEvent logs an access transaction to patient records
type AccessEvent struct {
	EventID     string `json:"eventId"`
	RecordID    string `json:"recordId"`
	AccessorID  string `json:"accessorId"`
	PatientHash string `json:"patientHash"`
	Purpose     string `json:"purpose"`
	Timestamp   string `json:"timestamp"`
}

// HistoryResult wraps query history results
type HistoryResult struct {
	TxId      string          `json:"txId"`
	Timestamp string          `json:"timestamp"`
	IsDelete  bool            `json:"isDelete"`
	Value     json.RawMessage `json:"value"`
}

// InitLedger initializes the chaincode
func (c *HealthcareContract) InitLedger(ctx contractapi.TransactionContextInterface) error {
	fmt.Println("Healthcare smart contract initialized successfully.")
	return nil
}

// 1. RegisterMedicalRecord registers generic medical record metadata
func (c *HealthcareContract) RegisterMedicalRecord(ctx contractapi.TransactionContextInterface, recordId, recordType, patientHash, documentHash, issuerId, extraMeta string) error {
	exists, err := ctx.GetStub().GetState(recordId)
	if err != nil {
		return fmt.Errorf("failed to read from world state: %v", err)
	}
	if exists != nil {
		return fmt.Errorf("record %s already exists", recordId)
	}

	clientMSP, _ := ctx.GetClientIdentity().GetMSPID()
	txTimestamp, _ := ctx.GetStub().GetTxTimestamp()
	timestampStr := time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC().Format(time.RFC3339)

	record := RecordMetadata{
		RecordID:      recordId,
		RecordType:    recordType,
		PatientHash:   patientHash,
		DocumentHash:  documentHash,
		IssuingOrgMSP: clientMSP,
		IssuerID:      issuerId,
		Timestamp:     timestampStr,
		Version:       1,
		Status:        "ACTIVE",
		ExtraMetaJSON: extraMeta,
	}

	recordBytes, err := json.Marshal(record)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(recordId, recordBytes)
}

// 2. VerifyMedicalRecord verifies whether a given documentHash matches the registered hash
func (c *HealthcareContract) VerifyMedicalRecord(ctx contractapi.TransactionContextInterface, recordId, documentHash string) (string, error) {
	recordBytes, err := ctx.GetStub().GetState(recordId)
	if err != nil {
		return "", fmt.Errorf("failed to read from world state: %v", err)
	}
	if recordBytes == nil {
		return "NOT_FOUND", nil
	}

	var record RecordMetadata
	if err := json.Unmarshal(recordBytes, &record); err != nil {
		return "", err
	}

	if record.Status == "REVOKED" {
		return "REVOKED", nil
	}

	if record.DocumentHash == documentHash {
		return "VERIFIED", nil
	}

	return "MISMATCH", nil
}

// 3. RegisterPrescription registers a new e-prescription
func (c *HealthcareContract) RegisterPrescription(ctx contractapi.TransactionContextInterface, prescriptionId, patientHash, documentHash, doctorId, extraMeta string) error {
	return c.RegisterMedicalRecord(ctx, prescriptionId, "PRESCRIPTION", patientHash, documentHash, doctorId, extraMeta)
}

// 4. VerifyPrescription verifies prescription authenticity and status
func (c *HealthcareContract) VerifyPrescription(ctx contractapi.TransactionContextInterface, prescriptionId, documentHash string) (string, error) {
	recordBytes, err := ctx.GetStub().GetState(prescriptionId)
	if err != nil {
		return "", err
	}
	if recordBytes == nil {
		return "NOT_FOUND", nil
	}

	var record RecordMetadata
	if err := json.Unmarshal(recordBytes, &record); err != nil {
		return "", err
	}

	if record.DocumentHash != documentHash {
		return "MISMATCH", nil
	}

	return record.Status, nil
}

// 5. RegisterLabReport registers a finalized laboratory diagnostic report
func (c *HealthcareContract) RegisterLabReport(ctx contractapi.TransactionContextInterface, reportId, patientHash, documentHash, labId, extraMeta string) error {
	return c.RegisterMedicalRecord(ctx, reportId, "LAB_REPORT", patientHash, documentHash, labId, extraMeta)
}

// 6. VerifyLabReport verifies lab report authenticity and hash match
func (c *HealthcareContract) VerifyLabReport(ctx contractapi.TransactionContextInterface, reportId, documentHash string) (string, error) {
	return c.VerifyMedicalRecord(ctx, reportId, documentHash)
}

// 7. RecordConsentEvent records a new patient consent grant
func (c *HealthcareContract) RecordConsentEvent(ctx contractapi.TransactionContextInterface, consentId, patientHash, granteeId, scope, expiresAt string) error {
	txTimestamp, _ := ctx.GetStub().GetTxTimestamp()
	timestampStr := time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC().Format(time.RFC3339)

	event := ConsentEvent{
		ConsentID:   consentId,
		PatientHash: patientHash,
		GranteeID:   granteeId,
		Scope:       scope,
		ExpiresAt:   expiresAt,
		Status:      "ACTIVE",
		Timestamp:   timestampStr,
	}

	eventBytes, err := json.Marshal(event)
	if err != nil {
		return err
	}

	key := fmt.Sprintf("CONSENT_%s", consentId)
	return ctx.GetStub().PutState(key, eventBytes)
}

// 8. RecordAccessEvent records an audit event when a stakeholder accesses a record
func (c *HealthcareContract) RecordAccessEvent(ctx contractapi.TransactionContextInterface, eventId, recordId, accessorId, patientHash, purpose string) error {
	txTimestamp, _ := ctx.GetStub().GetTxTimestamp()
	timestampStr := time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC().Format(time.RFC3339)

	access := AccessEvent{
		EventID:     eventId,
		RecordID:    recordId,
		AccessorID:  accessorId,
		PatientHash: patientHash,
		Purpose:     purpose,
		Timestamp:   timestampStr,
	}

	accessBytes, err := json.Marshal(access)
	if err != nil {
		return err
	}

	key := fmt.Sprintf("AUDIT_%s", eventId)
	return ctx.GetStub().PutState(key, accessBytes)
}

// 9. RevokeConsent revokes an existing patient consent
func (c *HealthcareContract) RevokeConsent(ctx contractapi.TransactionContextInterface, consentId string) error {
	key := fmt.Sprintf("CONSENT_%s", consentId)
	eventBytes, err := ctx.GetStub().GetState(key)
	if err != nil {
		return err
	}
	if eventBytes == nil {
		return fmt.Errorf("consent %s not found", consentId)
	}

	var event ConsentEvent
	if err := json.Unmarshal(eventBytes, &event); err != nil {
		return err
	}

	event.Status = "REVOKED"
	updatedBytes, err := json.Marshal(event)
	if err != nil {
		return err
	}

	return ctx.GetStub().PutState(key, updatedBytes)
}

// 10. RecordDispensing marks a prescription as partially or fully dispensed
func (c *HealthcareContract) RecordDispensing(ctx contractapi.TransactionContextInterface, prescriptionId, dispensingId, pharmacistId, dispensingStatus string) error {
	recordBytes, err := ctx.GetStub().GetState(prescriptionId)
	if err != nil {
		return err
	}
	if recordBytes == nil {
		return fmt.Errorf("prescription %s not found", prescriptionId)
	}

	var record RecordMetadata
	if err := json.Unmarshal(recordBytes, &record); err != nil {
		return err
	}

	record.Status = dispensingStatus // e.g. "DISPENSED" or "PARTIALLY_DISPENSED"
	record.Version++

	updatedBytes, err := json.Marshal(record)
	if err != nil {
		return err
	}

	// Also record a specific dispensing transaction state
	dispensingKey := fmt.Sprintf("DISPENSING_%s", dispensingId)
	ctx.GetStub().PutState(dispensingKey, []byte(fmt.Sprintf(`{"prescriptionId":"%s","pharmacistId":"%s","status":"%s"}`, prescriptionId, pharmacistId, dispensingStatus)))

	return ctx.GetStub().PutState(prescriptionId, updatedBytes)
}

// 11. GetRecordMetadata retrieves metadata for any registered record
func (c *HealthcareContract) GetRecordMetadata(ctx contractapi.TransactionContextInterface, recordId string) (*RecordMetadata, error) {
	recordBytes, err := ctx.GetStub().GetState(recordId)
	if err != nil {
		return nil, fmt.Errorf("failed to read from world state: %v", err)
	}
	if recordBytes == nil {
		return nil, fmt.Errorf("record %s does not exist", recordId)
	}

	var record RecordMetadata
	if err := json.Unmarshal(recordBytes, &record); err != nil {
		return nil, err
	}

	return &record, nil
}

// 12. GetTransactionHistory retrieves the modification history for a given key
func (c *HealthcareContract) GetTransactionHistory(ctx contractapi.TransactionContextInterface, recordId string) ([]HistoryResult, error) {
	iterator, err := ctx.GetStub().GetHistoryForKey(recordId)
	if err != nil {
		return nil, err
	}
	defer iterator.Close()

	var history []HistoryResult
	for iterator.HasNext() {
		mod, err := iterator.Next()
		if err != nil {
			return nil, err
		}

		timestampStr := ""
		if mod.Timestamp != nil {
			timestampStr = time.Unix(mod.Timestamp.Seconds, int64(mod.Timestamp.Nanos)).UTC().Format(time.RFC3339)
		}

		history = append(history, HistoryResult{
			TxId:      mod.TxId,
			Timestamp: timestampStr,
			IsDelete:  mod.IsDelete,
			Value:     mod.Value,
		})
	}

	return history, nil
}

func main() {
	chaincode, err := contractapi.NewChaincode(&HealthcareContract{})
	if err != nil {
		fmt.Printf("Error creating healthcare chaincode: %s", err.Error())
		return
	}

	if err := chaincode.Start(); err != nil {
		fmt.Printf("Error starting healthcare chaincode: %s", err.Error())
	}
}
