"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isValidISODate } from "@/lib/dates";

export async function saveChild(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const birthdate = String(formData.get("birthdate") ?? "");

  if (!name || !isValidISODate(birthdate)) {
    redirect(
      "/settings?error=" + encodeURIComponent("Enter a name and birthdate")
    );
  }
  if (new Date(birthdate + "T00:00:00") > new Date()) {
    redirect(
      "/settings?error=" + encodeURIComponent("Birthdate can't be in the future")
    );
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: existing } = await supabase
    .from("children")
    .select("id")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("children")
        .update({ name, birthdate })
        .eq("id", existing.id)
    : await supabase
        .from("children")
        .insert({ user_id: userId, name, birthdate });

  if (error) {
    redirect("/settings?error=" + encodeURIComponent(error.message));
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  redirect("/settings?message=" + encodeURIComponent("Profile saved"));
}
