import Link from "next/link";
import { ActionForm } from "@/app/_components/action-form";
import { AuthShell } from "@/app/_components/auth-shell";
import { input, label } from "@/app/_components/ui";
import { logIn } from "@/app/actions/auth";

export default function LoginPage() {
  return (
    <AuthShell
      title="Log in"
      footer={<>
        <Link href="/forgot-password" className="underline">Forgot your password?</Link>
        <span>New here? <Link href="/signup" className="underline">Create an account</Link></span>
      </>}
    >
      <ActionForm action={logIn} submit="Log in">
        <label className={label}>Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
        <label className={label}>Password<input name="password" type="password" required autoComplete="current-password" className={input} /></label>
      </ActionForm>
    </AuthShell>
  );
}
