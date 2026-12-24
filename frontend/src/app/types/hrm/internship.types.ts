export type InternshipType = 'INTERNSHIP' | 'CO_OP';
export type InternshipStatus =
  | 'ACTIVE'
  | 'PENDING_EVALUATION'
  | 'HR_REVIEW'
  | 'PASSED'
  | 'FAILED'
  | 'TERMINATED';

export interface HrmInternshipConfigDto {
  criterion1Label: string;
  criterion1Weight: number;
  criterion2Label: string;
  criterion2Weight: number;
  criterion3Label: string;
  criterion3Weight: number;
  passScoreThreshold: number;
  certificatePrefix: string;
  defaultSignerName: string;
  defaultSignerTitle: string;
  companyDisplayName: string;
}

export interface HrmInternshipDto {
  id: string;
  companyId: string;
  internCode: string;
  fullNameTh: string;
  fullNameEn: string;
  email: string;
  phone: string;
  university: string;
  faculty: string;
  studentCode: string;
  internshipType: InternshipType;
  departmentName: string;
  positionTitle: string;
  projectTitle: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  dailyAllowance: number;
  userId: string | null;
  accountAccessExpiresAt: string | null;
  mentorEmployeeId: string | null;
  mentorName: string;
  teamLeadEmployeeId: string | null;
  teamLeadName: string;
  hrOwnerEmployeeId: string | null;
  hrOwnerName: string;
  status: InternshipStatus;
  evalScore1: number | null;
  evalScore2: number | null;
  evalScore3: number | null;
  evalWeightedTotal: number | null;
  evalComment: string;
  evalSubmittedBy: string;
  evalSubmittedAt: string | null;
  hrReviewedBy: string;
  hrReviewedAt: string | null;
  hrReviewNote: string;
  overrideReason: string;
  hasCertificate: boolean;
  certificateNumber: string | null;
}

export interface UpsertHrmInternshipRequest {
  internCode: string;
  fullNameTh: string;
  fullNameEn: string;
  email: string;
  phone: string;
  university: string;
  faculty: string;
  studentCode: string;
  internshipType: InternshipType;
  departmentName: string;
  positionTitle: string;
  projectTitle: string;
  startDate: string;
  endDate: string;
  dailyAllowance: number;
  userId?: string | null;
  mentorEmployeeId?: string | null;
  mentorName: string;
  teamLeadEmployeeId?: string | null;
  teamLeadName: string;
  hrOwnerEmployeeId?: string | null;
  hrOwnerName: string;
  status?: InternshipStatus;
}

export interface SubmitInternEvaluationRequest {
  score1: number;
  score2: number;
  score3: number;
  comment: string;
}

export interface HrReviewInternRequest {
  decisionStatus: 'PASSED' | 'FAILED' | 'PENDING_EVALUATION' | 'TERMINATED';
  reviewNote: string;
  overrideReason?: string | null;
  overrideScore1?: number | null;
  overrideScore2?: number | null;
  overrideScore3?: number | null;
}

export interface IssueCertificateRequest {
  signerName?: string | null;
  signerTitle?: string | null;
  companyDisplayName?: string | null;
}

export interface HrmInternshipCertificateDto {
  id: string;
  internshipId: string;
  certificateNumber: string;
  verificationCode: string;
  companyDisplayName: string;
  internFullNameTh: string;
  internFullNameEn: string;
  university: string;
  faculty: string;
  studentCode: string;
  internshipType: InternshipType;
  departmentName: string;
  positionTitle: string;
  projectTitle: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  finalScore: number | null;
  signerName: string;
  signerTitle: string;
  issuedAt: string;
  printCount: number;
}
