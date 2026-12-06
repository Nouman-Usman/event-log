import Link from "next/link";
import { ActionForm } from "@/app/_components/action-form";
import { AuthShell } from "@/app/_components/auth-shell";
import { input, label } from "@/app/_components/ui";
import { forgotPassword } from "@/app/actions/auth";

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Reset your password" footer={<Link href="/login" className="underline">Back to log in</Link>}>
      <ActionForm action={forgotPassword} submit="Email me a reset link">
        <label className={label}>Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
      </ActionForm>
    </AuthShell>
  );
}
