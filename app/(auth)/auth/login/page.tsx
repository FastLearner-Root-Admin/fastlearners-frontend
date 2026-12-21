import { AuthLayout } from "@/components/auth/AuthLayout";
import { GoogleAuthChecker } from "@/components/auth/GoogleAuthChecker";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <AuthLayout>
      <GoogleAuthChecker />
      <LoginForm />
    </AuthLayout>
  );
}
