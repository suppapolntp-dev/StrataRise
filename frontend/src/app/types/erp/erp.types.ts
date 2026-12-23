export interface ErpBusinessPartnerDto {
  id: string;
  partnerCode: string;
  name: string;
  taxId: string;
  isCustomer: boolean;
  isVendor: boolean;
  creditLimit: number;
  scorecardRating: number;
  paymentTermsDays: number;
  status: string;
}

export interface ErpDealLeadDto {
  id: string;
  dealCode: string;
  title: string;
  customerName: string;
  ownerName: string;
  stage: string;
  expectedValue: number;
  healthScore: number;
  expectedCloseDate: string;
}

export interface ErpSalesDocumentDto {
  id: string;
  docType: string;
  docNumber: string;
  customerName: string;
  issueDate: string;
  totalAmount: number;
  depositAmount: number;
  status: string;
  notes: string;
}

export interface ErpSalesTargetDto {
  id: string;
  periodCode: string;
  repName: string;
  teamName: string;
  quotaAmount: number;
  actualAmount: number;
  achievementPercent: number;
}

export interface ErpPurchaseDocumentDto {
  id: string;
  docType: string;
  docNumber: string;
  vendorName: string;
  issueDate: string;
  totalAmount: number;
  threeWayMatchStatus: string;
  status: string;
}

export interface ErpInventoryItemDto {
  id: string;
  skuCode: string;
  name: string;
  warehouseCode: string;
  binLocation: string;
  unitOfMeasure: string;
  quantityOnHand: number;
  reorderPoint: number;
  unitCostFifo: number;
  expiryDate: string | null;
  isActive: boolean;
}

export interface ErpStockMovementDto {
  id: string;
  movementNumber: string;
  movementType: string;
  skuCode: string;
  itemName: string;
  warehouseCode: string;
  quantity: number;
  unitCost: number;
  referenceDoc: string;
  occurredAt: string;
}

export interface ErpCycleCountDto {
  id: string;
  countNumber: string;
  warehouseCode: string;
  skuCode: string;
  systemQuantity: number;
  countedQuantity: number;
  variance: number;
  status: string;
  countDate: string;
}

export interface ErpJournalEntryDto {
  id: string;
  entryNumber: string;
  entryDate: string;
  periodCode: string;
  accountCode: string;
  accountName: string;
  description: string;
  debitAmount: number;
  creditAmount: number;
  costCenter: string;
  status: string;
}

export interface ErpLedgerInvoiceDto {
  id: string;
  ledgerType: string;
  invoiceNumber: string;
  partnerName: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  balance: number;
  currencyCode: string;
  status: string;
}

export interface ErpTaxAssetRecordDto {
  id: string;
  recordType: string;
  referenceCode: string;
  title: string;
  periodCode: string;
  baseAmount: number;
  taxOrDepreciationAmount: number;
  status: string;
}

export interface ErpBudgetControlDto {
  id: string;
  budgetCode: string;
  fiscalYear: string;
  departmentName: string;
  projectName: string;
  allocatedAmount: number;
  spentAmount: number;
  utilizationPercent: number;
  thresholdPercent: number;
  status: string;
}
