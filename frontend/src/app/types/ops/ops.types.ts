export interface OpsSupportTicketDto {
  id: string; ticketNumber: string; recordKind: string; customerName: string;
  subject: string; priority: string; slaHours: number; assigneeName: string; serialNumber: string; status: string;
}
export interface OpsBomRoutingDto {
  id: string; bomCode: string; productName: string; versionCode: string;
  workCenter: string; componentsSummary: string; standardCost: number; status: string;
}
export interface OpsWorkOrderDto {
  id: string; orderNumber: string; orderType: string; productName: string;
  plannedQty: number; completedQty: number; scrapQty: number; scheduledDate: string; status: string;
}
export interface OpsQualityRecordDto {
  id: string; recordType: string; referenceCode: string; gateOrCategory: string;
  title: string; inspectorOrOwner: string; severity: string; status: string; occurredDate: string; notes: string;
}
export interface OpsLegalRecordDto {
  id: string; recordType: string; referenceCode: string; title: string;
  counterparty: string; expiryDate: string; status: string; notes: string;
}
export interface OpsFacilityRecordDto {
  id: string; recordType: string; referenceCode: string; assetOrRoom: string;
  title: string; requestedBy: string; scheduledDate: string; costAmount: number; status: string;
}
export interface OpsMarketingItemDto {
  id: string; itemType: string; code: string; title: string;
  channelOrRule: string; budgetOrDiscount: number; revenueGenerated: number; roiPercent: number; status: string;
}
export interface OpsCreativeItemDto {
  id: string; itemType: string; code: string; title: string;
  assigneeOrCreator: string; stageOrCategory: string; amount: number; status: string;
}
export interface OpsProjectItemDto {
  id: string; itemType: string; code: string; projectName: string;
  ownerName: string; budgetOrHours: number; actualCostOrBillable: number; progressPercent: number; status: string;
}
export interface OpsPosTransactionDto {
  id: string; receiptNumber: string; channel: string; customerName: string;
  itemSummary: string; itemCount: number; totalAmount: number; paymentMethod: string; status: string; occurredAt: string;
}
export interface ExecutiveBiSummaryDto {
  totalSalesRevenue: number; totalPosRevenue: number; outstandingAr: number; outstandingAp: number;
  inventoryValueFifo: number; latestPayrollGross: number; payrollToRevenuePercent: number;
  cashRunwayMonths: number; lowStockSkuCount: number; openQualityAlerts: number;
}
