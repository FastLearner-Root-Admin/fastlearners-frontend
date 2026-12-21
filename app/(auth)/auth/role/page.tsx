import { AuthLayout } from "@/components/auth/AuthLayout";
import { RoleSelectionForm } from "@/components/auth/RoleSelectionForm";

export default function RoleSelectionPage() {
  return (
    <AuthLayout maxWidthClassName="max-w-4xl">
      <RoleSelectionForm />
    </AuthLayout>
  );
}
