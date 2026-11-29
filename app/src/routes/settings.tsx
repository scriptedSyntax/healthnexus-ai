import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { LabelKey } from "@/components/app/LabelKey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDataState } from "@/lib/data/store";
import { useProfile, type Profile } from "@/lib/profile";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings & Profile — HealthNexus AI" }, { name: "description", content: "Settings & Profile in HealthNexus AI." }, { property: "og:title", content: "Settings & Profile — HealthNexus AI" }, { property: "og:description", content: "Settings & Profile in HealthNexus AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile, update, reset } = useProfile();
  const { dataset } = useDataState();
  const [form, setForm] = useState<Profile>(profile);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const countries = [...dataset.countries].sort((a, b) => a.country_name.localeCompare(b.country_name));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Name and email cannot be empty.");
      return;
    }
    update({ ...form, name: form.name.trim(), email: form.email.trim(), organisation: form.organisation.trim(), role: form.role.trim() });
    toast.success("Profile saved.");
  };

  const onReset = () => {
    reset();
    toast("Profile restored to defaults.");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings & Profile" subtitle="Local workspace preferences stored in this browser only — no account or server sync." />

      <form onSubmit={onSubmit} className="max-w-2xl space-y-5 rounded-lg border bg-card p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="p-name" className="text-xs">Full name</Label>
            <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9 text-sm" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-email" className="text-xs">Email</Label>
            <Input id="p-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-9 text-sm" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-org" className="text-xs">Organisation</Label>
            <Input id="p-org" value={form.organisation} onChange={(e) => setForm({ ...form, organisation: e.target.value })} className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-role" className="text-xs">Role</Label>
            <Input id="p-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-country" className="text-xs">Preferred country</Label>
            <Select value={form.preferredCountry} onValueChange={(v) => setForm({ ...form, preferredCountry: v })}>
              <SelectTrigger id="p-country" className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All countries</SelectItem>
                {countries.map((c) => <SelectItem key={c.country_id} value={String(c.country_id)}>{c.country_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-density" className="text-xs">Display density</Label>
            <Select value={form.density} onValueChange={(v) => setForm({ ...form, density: v as Profile["density"] })}>
              <SelectTrigger id="p-density" className="h-9 text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="comfortable">Comfortable</SelectItem>
                <SelectItem value="compact">Compact</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button type="submit" size="sm">Save preferences</Button>
          <Button type="button" variant="outline" size="sm" onClick={onReset}>Reset profile</Button>
        </div>
      </form>
      <LabelKey items={[
        { label: "Preferred country", description: "starting country selection" },
        { label: "Comfortable", description: "standard spacing" },
        { label: "Compact", description: "tighter spacing" },
      ]} />
    </div>
  );
}
