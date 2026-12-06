"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/app/_components/action-form";

const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

// Email links must point at our own site, never at a host taken from the request (reset-link poisoning).
function siteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000");
  if (!url) throw new Error("NEXT_PUBLIC_SITE_URL is not set");
  return url.replace(/\/$/, "");
}

export async function signUp(_: FormState, data: FormData): Promise<FormState> {
  const email = str(data, "email"), password = String(data.get("password") ?? ""), name = str(data, "name");
  if (!email || !name) return { error: "Enter your name and email." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const supabase = await createClient();
  const { data: res, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { display_name: name }, emailRedirectTo: `${siteUrl()}/auth/callback` },
  });
  if (error) return { error: error.message };
  if (res.session) redirect("/dashboard");
  return { message: "Check your email for a link to confirm your account." };
}

export async function logIn(_: FormState, data: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(data, "email"), password: String(data.get("password") ?? ""),
  });
  if (error) return { error: "Email or password is wrong." };
  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function forgotPassword(_: FormState, data: FormData): Promise<FormState> {
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(str(data, "email"), {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });
  // Same answer whether or not the address has an account, so this can't be used to probe for hosts.
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function resetPassword(_: FormState, data: FormData): Promise<FormState> {
  const password = String(data.get("password") ?? "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/dashboard");
}
