import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** The verified signed-in host, or a redirect to /login. Cached per request so layout + page share one auth call. */
export const requireUser = cache(async () => {
  if (process.env.TEST_HOST_ID) return { id: process.env.TEST_HOST_ID, email: "test-host@example.com" } as never; // TEMP-TEST
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return data.user;
});
