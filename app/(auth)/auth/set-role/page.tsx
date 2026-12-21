import { AuthLayout } from "@/components/auth/AuthLayout";
import { RoleSelectionForm } from "@/components/auth/RoleSelectionForm";

export default function SetRolePage() {
  return (
    <AuthLayout maxWidthClassName="max-w-4xl">
      <RoleSelectionForm />
    </AuthLayout>
  );
}
