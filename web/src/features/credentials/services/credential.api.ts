import { ICredential } from "@/types";
import {
  getCredentialsAction,
  revealCredentialAction,
  createCredentialAction,
  updateCredentialAction,
  deleteCredentialAction,
} from "@/app/actions/credential.actions";

export class CredentialApiClient {
  static async list(params?: {
    category?: string;
    search?: string;
  }): Promise<ICredential[]> {
    return getCredentialsAction(params);
  }

  static async reveal(id: string): Promise<ICredential> {
    return revealCredentialAction(id);
  }

  static async create(payload: Partial<ICredential>): Promise<ICredential> {
    return createCredentialAction(payload);
  }

  static async update(id: string, payload: Partial<ICredential>): Promise<ICredential> {
    return updateCredentialAction(id, payload);
  }

  static async remove(id: string): Promise<void> {
    await deleteCredentialAction(id);
  }
}
