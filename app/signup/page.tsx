import Link from "next/link";
import { ActionForm } from "@/app/_components/action-form";
import { AuthShell } from "@/app/_components/auth-shell";
import { input, label } from "@/app/_components/ui";
import { signUp } from "@/app/actions/auth";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" footer={<span>Have an account? <Link href="/login" className="underline">Log in</Link></span>}>
      <ActionForm action={signUp} submit="Create account">
        <label className={label}>Your name<input name="name" required autoComplete="name" className={input} /></label>
        <label className={label}>Email<input name="email" type="email" required autoComplete="email" className={input} /></label>
        <label className={label}>Password<input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} /></label>
      </ActionForm>
    </AuthShell>
  );
}
