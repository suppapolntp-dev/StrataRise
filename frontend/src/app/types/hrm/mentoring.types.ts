export interface HrmBuddySummaryDto {
  assignmentId: string;
  mentorEmployeeId: string;
  mentorCode: string;
  mentorNameTh: string;
  mentorDepartment: string;
  mentorPosition: string;
  startDate: string;
  status: string;
}

export interface HrmProbationEvaluationDto {
  id: string;
  employeeProfileId: string;
  employeeCode: string;
  employeeNameTh: string;
  departmentName: string;
  positionTitle: string;
  employmentStatus: string;
  joinedDate: string;
  milestoneDay: number;
  score1: number | null;
  score2: number | null;
  score3: number | null;
  weightedTotal: number | null;
  comment: string;
  submittedByName: string;
  submittedAt: string | null;
  hrDecision: 'PENDING' | 'PASS' | 'EXTEND' | 'FAIL';
  hrNote: string;
  hrReviewedBy: string;
  hrReviewedAt: string | null;
}

export interface CoreProbationMenteeDto {
  employeeProfileId: string;
  employeeCode: string;
  fullNameTh: string;
  departmentName: string;
  positionTitle: string;
  employmentStatus: string;
  joinedDate: string;
  evaluations: HrmProbationEvaluationDto[];
}

export interface SubmitProbationEvaluationRequest {
  employeeProfileId: string;
  milestoneDay: number;
  score1: number;
  score2: number;
  score3: number;
  comment?: string;
}
