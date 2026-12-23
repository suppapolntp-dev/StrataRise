import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  ErpBudgetControlDto,
  ErpBusinessPartnerDto,
  ErpCycleCountDto,
  ErpDealLeadDto,
  ErpInventoryItemDto,
  ErpJournalEntryDto,
  ErpLedgerInvoiceDto,
  ErpPurchaseDocumentDto,
  ErpSalesDocumentDto,
  ErpSalesTargetDto,
  ErpStockMovementDto,
  ErpTaxAssetRecordDto,
} from '../types/erp/erp.types';

@Injectable({ providedIn: 'root' })
export class ErpApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);
  private get base(): string {
    return `${this.config.apiBaseUrl}/erp`;
  }

  // Sales
  getDeals(): Observable<ErpDealLeadDto[]> { return this.http.get<ErpDealLeadDto[]>(`${this.base}/deals`); }
  createDeal(p: Record<string, unknown>): Observable<ErpDealLeadDto> { return this.http.post<ErpDealLeadDto>(`${this.base}/deals`, p); }
  updateDealStage(id: string, stage: string): Observable<ErpDealLeadDto> { return this.http.put<ErpDealLeadDto>(`${this.base}/deals/${id}/stage`, { stage }); }

  getSalesDocs(docType?: string): Observable<ErpSalesDocumentDto[]> {
    const params = docType && docType !== 'ALL' ? new HttpParams().set('docType', docType) : new HttpParams();
    return this.http.get<ErpSalesDocumentDto[]>(`${this.base}/sales-docs`, { params });
  }
  createSalesDoc(p: Record<string, unknown>): Observable<ErpSalesDocumentDto> { return this.http.post<ErpSalesDocumentDto>(`${this.base}/sales-docs`, p); }
  updateSalesDocStatus(id: string, status: string): Observable<ErpSalesDocumentDto> { return this.http.put<ErpSalesDocumentDto>(`${this.base}/sales-docs/${id}/status`, { status }); }

  getSalesTargets(): Observable<ErpSalesTargetDto[]> { return this.http.get<ErpSalesTargetDto[]>(`${this.base}/sales-targets`); }
  createSalesTarget(p: Record<string, unknown>): Observable<ErpSalesTargetDto> { return this.http.post<ErpSalesTargetDto>(`${this.base}/sales-targets`, p); }

  // Procurement
  getPartners(): Observable<ErpBusinessPartnerDto[]> { return this.http.get<ErpBusinessPartnerDto[]>(`${this.base}/partners`); }
  createPartner(p: Record<string, unknown>): Observable<ErpBusinessPartnerDto> { return this.http.post<ErpBusinessPartnerDto>(`${this.base}/partners`, p); }

  getPurchaseDocs(docType?: string): Observable<ErpPurchaseDocumentDto[]> {
    const params = docType && docType !== 'ALL' ? new HttpParams().set('docType', docType) : new HttpParams();
    return this.http.get<ErpPurchaseDocumentDto[]>(`${this.base}/purchase-docs`, { params });
  }
  createPurchaseDoc(p: Record<string, unknown>): Observable<ErpPurchaseDocumentDto> { return this.http.post<ErpPurchaseDocumentDto>(`${this.base}/purchase-docs`, p); }
  updatePurchaseDocStatus(id: string, status: string, threeWayMatchStatus?: string): Observable<ErpPurchaseDocumentDto> {
    return this.http.put<ErpPurchaseDocumentDto>(`${this.base}/purchase-docs/${id}/status`, { status, threeWayMatchStatus });
  }

  // Inventory
  getSkus(): Observable<ErpInventoryItemDto[]> { return this.http.get<ErpInventoryItemDto[]>(`${this.base}/skus`); }
  createSku(p: Record<string, unknown>): Observable<ErpInventoryItemDto> { return this.http.post<ErpInventoryItemDto>(`${this.base}/skus`, p); }

  getMovements(): Observable<ErpStockMovementDto[]> { return this.http.get<ErpStockMovementDto[]>(`${this.base}/stock-movements`); }
  createMovement(p: Record<string, unknown>): Observable<ErpStockMovementDto> { return this.http.post<ErpStockMovementDto>(`${this.base}/stock-movements`, p); }

  getCycleCounts(): Observable<ErpCycleCountDto[]> { return this.http.get<ErpCycleCountDto[]>(`${this.base}/cycle-counts`); }
  createCycleCount(p: Record<string, unknown>): Observable<ErpCycleCountDto> { return this.http.post<ErpCycleCountDto>(`${this.base}/cycle-counts`, p); }
  verifyCycleCount(id: string, countedQuantity: number): Observable<ErpCycleCountDto> { return this.http.put<ErpCycleCountDto>(`${this.base}/cycle-counts/${id}/verify`, { countedQuantity }); }

  // Accounting
  getJournals(): Observable<ErpJournalEntryDto[]> { return this.http.get<ErpJournalEntryDto[]>(`${this.base}/journal-entries`); }
  createJournal(p: Record<string, unknown>): Observable<ErpJournalEntryDto> { return this.http.post<ErpJournalEntryDto>(`${this.base}/journal-entries`, p); }
  postJournal(id: string): Observable<ErpJournalEntryDto> { return this.http.post<ErpJournalEntryDto>(`${this.base}/journal-entries/${id}/post`, {}); }

  getLedgerInvoices(ledgerType?: string): Observable<ErpLedgerInvoiceDto[]> {
    const params = ledgerType && ledgerType !== 'ALL' ? new HttpParams().set('ledgerType', ledgerType) : new HttpParams();
    return this.http.get<ErpLedgerInvoiceDto[]>(`${this.base}/ledger-invoices`, { params });
  }
  createLedgerInvoice(p: Record<string, unknown>): Observable<ErpLedgerInvoiceDto> { return this.http.post<ErpLedgerInvoiceDto>(`${this.base}/ledger-invoices`, p); }
  payLedgerInvoice(id: string, paymentAmount: number): Observable<ErpLedgerInvoiceDto> { return this.http.post<ErpLedgerInvoiceDto>(`${this.base}/ledger-invoices/${id}/pay`, { paymentAmount }); }

  getTaxAssets(recordType?: string): Observable<ErpTaxAssetRecordDto[]> {
    const params = recordType && recordType !== 'ALL' ? new HttpParams().set('recordType', recordType) : new HttpParams();
    return this.http.get<ErpTaxAssetRecordDto[]>(`${this.base}/tax-assets`, { params });
  }
  createTaxAsset(p: Record<string, unknown>): Observable<ErpTaxAssetRecordDto> { return this.http.post<ErpTaxAssetRecordDto>(`${this.base}/tax-assets`, p); }

  getBudgets(): Observable<ErpBudgetControlDto[]> { return this.http.get<ErpBudgetControlDto[]>(`${this.base}/budgets`); }
  createBudget(p: Record<string, unknown>): Observable<ErpBudgetControlDto> { return this.http.post<ErpBudgetControlDto>(`${this.base}/budgets`, p); }

  updateDeal(id: string, p: Record<string, unknown>): Observable<ErpDealLeadDto> { return this.http.put<ErpDealLeadDto>(`${this.base}/deals/${id}`, p); }
  deleteDeal(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/deals/${id}`); }

  updateSalesDoc(id: string, p: Record<string, unknown>): Observable<ErpSalesDocumentDto> { return this.http.put<ErpSalesDocumentDto>(`${this.base}/sales-docs/${id}`, p); }
  deleteSalesDoc(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/sales-docs/${id}`); }

  updateSalesTarget(id: string, p: Record<string, unknown>): Observable<ErpSalesTargetDto> { return this.http.put<ErpSalesTargetDto>(`${this.base}/sales-targets/${id}`, p); }
  deleteSalesTarget(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/sales-targets/${id}`); }

  updatePartner(id: string, p: Record<string, unknown>): Observable<ErpBusinessPartnerDto> { return this.http.put<ErpBusinessPartnerDto>(`${this.base}/partners/${id}`, p); }
  deletePartner(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/partners/${id}`); }

  updatePurchaseDoc(id: string, p: Record<string, unknown>): Observable<ErpPurchaseDocumentDto> { return this.http.put<ErpPurchaseDocumentDto>(`${this.base}/purchase-docs/${id}`, p); }
  deletePurchaseDoc(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/purchase-docs/${id}`); }

  updateSku(id: string, p: Record<string, unknown>): Observable<ErpInventoryItemDto> { return this.http.put<ErpInventoryItemDto>(`${this.base}/skus/${id}`, p); }
  deleteSku(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/skus/${id}`); }

  deleteMovement(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/stock-movements/${id}`); }

  updateCycleCount(id: string, p: Record<string, unknown>): Observable<ErpCycleCountDto> { return this.http.put<ErpCycleCountDto>(`${this.base}/cycle-counts/${id}`, p); }
  deleteCycleCount(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/cycle-counts/${id}`); }

  updateJournal(id: string, p: Record<string, unknown>): Observable<ErpJournalEntryDto> { return this.http.put<ErpJournalEntryDto>(`${this.base}/journal-entries/${id}`, p); }
  deleteJournal(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/journal-entries/${id}`); }

  updateLedgerInvoice(id: string, p: Record<string, unknown>): Observable<ErpLedgerInvoiceDto> { return this.http.put<ErpLedgerInvoiceDto>(`${this.base}/ledger-invoices/${id}`, p); }
  deleteLedgerInvoice(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/ledger-invoices/${id}`); }

  updateTaxAsset(id: string, p: Record<string, unknown>): Observable<ErpTaxAssetRecordDto> { return this.http.put<ErpTaxAssetRecordDto>(`${this.base}/tax-assets/${id}`, p); }
  deleteTaxAsset(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/tax-assets/${id}`); }

  updateBudget(id: string, p: Record<string, unknown>): Observable<ErpBudgetControlDto> { return this.http.put<ErpBudgetControlDto>(`${this.base}/budgets/${id}`, p); }
  deleteBudget(id: string): Observable<void> { return this.http.delete<void>(`${this.base}/budgets/${id}`); }
}
