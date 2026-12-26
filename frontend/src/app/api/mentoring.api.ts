import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../core/config/app-config.token';
import {
  CoreProbationMenteeDto,
  HrmBuddySummaryDto,
  HrmProbationEvaluationDto,
  SubmitProbationEvaluationRequest,
} from '../types/hrm/mentoring.types';

@Injectable({ providedIn: 'root' })
export class MentoringApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  listEmployeeBuddies(employeeId: string): Observable<HrmBuddySummaryDto[]> {
    return this.http.get<HrmBuddySummaryDto[]>(
      `${this.config.apiBaseUrl}/hrm/mentoring/employees/${employeeId}/buddies`,
    );
  }

  replaceEmployeeBuddies(employeeId: string, mentorEmployeeIds: string[], note?: string): Observable<HrmBuddySummaryDto[]> {
    return this.http.put<HrmBuddySummaryDto[]>(
      `${this.config.apiBaseUrl}/hrm/mentoring/employees/${employeeId}/buddies`,
      { mentorEmployeeIds, note },
    );
  }

  listProbationEvaluations(employeeId?: string): Observable<HrmProbationEvaluationDto[]> {
    let params = new HttpParams();
    if (employeeId) {
      params = params.set('employeeId', employeeId);
    }
    return this.http.get<HrmProbationEvaluationDto[]>(
      `${this.config.apiBaseUrl}/hrm/mentoring/probation-evaluations`,
      { params },
    );
  }

  reviewProbation(evaluationId: string, decision: string, note?: string): Observable<HrmProbationEvaluationDto> {
    return this.http.post<HrmProbationEvaluationDto>(
      `${this.config.apiBaseUrl}/hrm/mentoring/probation-evaluations/${evaluationId}/review`,
      { decision, note },
    );
  }

  listMyProbationMentees(): Observable<CoreProbationMenteeDto[]> {
    return this.http.get<CoreProbationMenteeDto[]>(
      `${this.config.apiBaseUrl}/core/mentees/probation`,
    );
  }

  submitProbationEvaluation(request: SubmitProbationEvaluationRequest): Observable<HrmProbationEvaluationDto> {
    return this.http.post<HrmProbationEvaluationDto>(
      `${this.config.apiBaseUrl}/core/mentees/probation/evaluate`,
      request,
    );
  }
}
