import { InterviewQuestionRepository } from "../repositories/interview-question.repository";
import { IInterviewQuestion } from "@/types";
import {
  CreateInterviewQuestionInput,
  UpdateInterviewQuestionInput,
  ReviewQuestionInput,
  QuestionQueryInput,
} from "../validators/interview-question.validator";

export class InterviewQuestionService {
  static async listQuestions(
    userId: string,
    filter?: QuestionQueryInput
  ): Promise<{ questions: IInterviewQuestion[]; total: number; page: number; limit: number }> {
    return InterviewQuestionRepository.findQuestions(userId, filter);
  }

  static async getQuestion(userId: string, id: string): Promise<IInterviewQuestion> {
    const question = await InterviewQuestionRepository.findById(userId, id);
    if (!question) {
      const err = new Error("Question not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return question;
  }

  static async createQuestion(
    userId: string,
    input: CreateInterviewQuestionInput
  ): Promise<IInterviewQuestion> {
    return InterviewQuestionRepository.createQuestion(userId, input);
  }

  static async updateQuestion(
    userId: string,
    id: string,
    input: UpdateInterviewQuestionInput
  ): Promise<IInterviewQuestion> {
    const updated = await InterviewQuestionRepository.updateQuestion(userId, id, input);
    if (!updated) {
      const err = new Error("Question not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async deleteQuestion(userId: string, id: string): Promise<void> {
    const deleted = await InterviewQuestionRepository.deleteQuestion(userId, id);
    if (!deleted) {
      const err = new Error("Question not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
  }

  static async toggleBookmark(userId: string, id: string): Promise<IInterviewQuestion> {
    const updated = await InterviewQuestionRepository.toggleBookmark(userId, id);
    if (!updated) {
      const err = new Error("Question not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }

  static async reviewQuestion(
    userId: string,
    id: string,
    input: ReviewQuestionInput
  ): Promise<IInterviewQuestion> {
    const updated = await InterviewQuestionRepository.updateReview(userId, id, input);
    if (!updated) {
      const err = new Error("Question not found or access denied.");
      (err as any).statusCode = 404;
      throw err;
    }
    return updated;
  }
}
