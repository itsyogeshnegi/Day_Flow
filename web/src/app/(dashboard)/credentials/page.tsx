import { CredentialsDashboard } from "@/features/credentials/components/CredentialsDashboard";

export const metadata = {
  title: "Credentials Vault | DayFlow",
  description: "AES-256-GCM encrypted platform IDs, passwords, and security notes.",
};

export default function CredentialsPage() {
  return <CredentialsDashboard />;
}
