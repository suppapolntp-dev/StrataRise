export type DocumentAttachmentKind =
  | 'BORROW_FORM'
  | 'RETURN_PROOF'
  | 'USAGE_CERT'
  | 'RECEIPT'
  | 'CONTRACT'
  | 'KYC'
  | 'EVIDENCE'
  | 'OTHER';

export interface DocumentAttachmentDto {
  id: string;
  entityType: string;
  entityId: string;
  docKind: DocumentAttachmentKind;
  purposeNote: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  uploadedByUserId: string;
  uploadedByName: string;
  createdAt: string;
}

export interface AttachmentKindOption {
  value: DocumentAttachmentKind;
  labelTh: string;
  labelEn: string;
}

export const ATTACHMENT_KIND_OPTIONS: AttachmentKindOption[] = [
  { value: 'BORROW_FORM', labelTh: 'ใบยืมอุปกรณ์/เอกสาร', labelEn: 'Borrow Form' },
  { value: 'RETURN_PROOF', labelTh: 'หลักฐานการคืน', labelEn: 'Return Proof' },
  { value: 'USAGE_CERT', labelTh: 'ใบรับรองการใช้งาน', labelEn: 'Usage Certificate' },
  { value: 'RECEIPT', labelTh: 'ใบเสร็จ / สลิป', labelEn: 'Receipt / Slip' },
  { value: 'CONTRACT', labelTh: 'สัญญา / ข้อตกลง', labelEn: 'Contract' },
  { value: 'KYC', labelTh: 'เอกสารยืนยันตัวตน/คู่ค้า', labelEn: 'KYC Document' },
  { value: 'EVIDENCE', labelTh: 'รูปถ่าย / หลักฐานประกอบ', labelEn: 'Evidence Photo' },
  { value: 'OTHER', labelTh: 'เอกสารอื่นๆ', labelEn: 'Other' },
];
