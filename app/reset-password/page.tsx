import { ActionForm } from "@/app/_components/action-form";
import { AuthShell } from "@/app/_components/auth-shell";
import { input, label } from "@/app/_components/ui";
import { resetPassword } from "@/app/actions/auth";

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password">
      <ActionForm action={resetPassword} submit="Save password">
        <label className={label}>New password<input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} /></label>
      </ActionForm>
    </AuthShell>
  );
}
