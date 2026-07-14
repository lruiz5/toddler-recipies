import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveChild } from "./actions";
import {
  ageBandForBirthdate,
  ageInYears,
} from "@/lib/nutrition/dv-reference";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  const supabase = await createClient();
  const { data: child } = await supabase
    .from("children")
    .select("name, birthdate")
    .order("created_at")
    .limit(1)
    .maybeSingle();

  return (
    <div className="mx-auto grid w-full max-w-lg gap-6">
      <h1 className="text-3xl font-semibold">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Child profile</CardTitle>
          <CardDescription>
            The birthdate picks which official DRI age band (1-3 or 4-8) the
            daily targets come from.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={saveChild} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                defaultValue={child?.name ?? ""}
                placeholder="e.g. Mia"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="birthdate">Birthdate</Label>
              <Input
                id="birthdate"
                name="birthdate"
                type="date"
                defaultValue={child?.birthdate ?? ""}
                required
              />
            </div>

            {child && (
              <p className="text-sm text-muted-foreground">
                Age {ageInYears(child.birthdate)} — daily targets use the ages{" "}
                {ageBandForBirthdate(child.birthdate)} DRI band.
              </p>
            )}

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p
                className="text-sm"
                style={{ color: "var(--viz-success-text)" }}
                role="status"
              >
                {message}
              </p>
            )}

            <Button type="submit" className="justify-self-start">
              Save
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
