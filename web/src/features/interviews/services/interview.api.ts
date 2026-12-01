import { IInterview, IInterviewSummary } from "@/types";
import {
  getInterviewsAction,
  createInterviewAction,
  updateInterviewAction,
  advanceInterviewRoundAction,
  deleteInterviewAction,
} from "@/app/actions/interview.actions";

export interface InterviewsPayload {
  interviews: IInterview[];
  summary: IInterviewSummary;
}

export class InterviewApiClient {
  static async list(params?: {
    status?: string;
    sourceType?: string;
    search?: string;
  }): Promise<InterviewsPayload> {
    return getInterviewsAction(params);
  }

  static async create(payload: Partial<IInterview>): Promise<IInterview> {
    return createInterviewAction(payload);
  }

  static async update(id: string, payload: Partial<IInterview>): Promise<IInterview> {
    return updateInterviewAction(id, payload);
  }

  static async advanceRound(
    id: string,
    nextRound: { roundName: string; dateKey: string; time?: string; notes?: string }
  ): Promise<IInterview> {
    return advanceInterviewRoundAction(id, nextRound);
  }

  static async remove(id: string): Promise<void> {
    await deleteInterviewAction(id);
  }
}
