export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function statusToneOf(status: string): StatusTone {
  switch (status.toUpperCase()) {
    case 'ON_TIME':
    case 'APPROVED':
    case 'REIMBURSED':
    case 'RESOLVED':
    case 'COMPLETED':
    case 'ON_TRACK':
    case 'ACTIVE':
      return 'success';
    case 'PENDING':
    case 'WAITING_APPROVAL':
    case 'LATE':
    case 'AT_RISK':
    case 'PROBATION':
    case 'IN_PROGRESS':
      return 'warning';
    case 'REJECTED':
    case 'ABSENT':
    case 'BEHIND':
    case 'RESIGNED':
      return 'danger';
    case 'LEAVE':
    case 'OPEN':
      return 'info';
    default:
      return 'neutral';
  }
}

export function statusLabelTh(status: string): string {
  switch (status.toUpperCase()) {
    case 'ON_TIME': return 'ตรงเวลา';
    case 'LATE': return 'มาสาย';
    case 'ABSENT': return 'ขาดงาน';
    case 'LEAVE': return 'ลางาน';
    case 'HOLIDAY': return 'วันหยุด';
    case 'PENDING': return 'รออนุมัติ';
    case 'APPROVED': return 'อนุมัติแล้ว';
    case 'REJECTED': return 'ไม่อนุมัติ';
    case 'CANCELLED': return 'ยกเลิก';
    case 'REIMBURSED': return 'โอนคืนแล้ว';
    case 'OPEN': return 'เปิดคำร้อง';
    case 'IN_PROGRESS': return 'กำลังดำเนินการ';
    case 'WAITING_APPROVAL': return 'รออนุมัติ';
    case 'RESOLVED': return 'เสร็จสิ้น';
    case 'CLOSED': return 'ปิดเคส';
    case 'ON_TRACK': return 'ตามแผน';
    case 'AT_RISK': return 'เฝ้าระวัง';
    case 'BEHIND': return 'ล่าช้า';
    case 'COMPLETED': return 'บรรลุเป้า';
    case 'ACTIVE': return 'ปฏิบัติงาน';
    case 'PROBATION': return 'ทดลองงาน';
    case 'ON_LEAVE': return 'ลาพักงาน';
    case 'RESIGNED': return 'พ้นสภาพ';
    default: return status;
  }
}

export function formatTimeShort(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCurrencyThb(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '—';
  return amount.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
