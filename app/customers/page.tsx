"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Customer = { id: string; name: string; general_phone: string | null; service_address: string | null; website: string | null };

export default function CustomersPage() {
  const router = useRouter();
  const [organizationId, setOrganizationId] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceAddress, setServiceAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { router.replace("/login"); return; }
    const { data: membership, error: membershipError } = await supabase
      .from("organization_memberships").select("organization_id")
      .eq("user_id", auth.user.id).limit(1).maybeSingle();
    if (membershipError || !membership) {
      setError(membershipError?.message || "No organization membership found.");
      setLoading(false);
      return;
    }
    setOrganizationId(membership.organization_id);
    const { data, error: customerError } = await supabase.from("customers")
      .select("id, name, general_phone, service_address, website")
      .eq("organization_id", membership.organization_id).order("name");
    if (customerError) setError(customerError.message);
    else setCustomers(data || []);
    setLoading(false);
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage(""); setSaving(true);
    const { error: insertError } = await supabase.from("customers").insert({
      organization_id: organizationId,
      name: name.trim(),
      general_phone: phone.trim() || null,
      service_address: serviceAddress.trim() || null,
      website: website.trim() || null,
    });
    setSaving(false);
    if (insertError) setError(insertError.message);
    else {
      setName(""); setPhone(""); setServiceAddress(""); setWebsite("");
      setMessage("Customer added.");
      await load();
    }
  }

  return <main className="min-h-screen">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/dashboard" className="text-xl font-bold">MillRight</Link>
        <Link href="/dashboard" className="text-sm font-medium text-slate-600 underline">Back to dashboard</Link>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-5 py-8">
      <h1 className="text-2xl font-bold">Customers</h1>
      <p className="mt-1 text-sm text-slate-600">Customer and facility records.</p>
      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-semibold">Customer list</h2>
          {loading ? <p className="text-sm text-slate-500">Loading customers…</p> :
            customers.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No customers have been added yet.</p> :
            <ul className="divide-y divide-slate-100">
              {customers.map(c => <li key={c.id} className="py-3">
                <div className="font-medium">{c.name}</div>
                <div className="mt-1 text-xs text-slate-500">{[c.service_address, c.general_phone, c.website].filter(Boolean).join(" · ") || "No additional details"}</div>
              </li>)}
            </ul>}
        </section>
        <section className="h-fit rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-semibold">Add customer</h2>
          <form onSubmit={addCustomer} className="space-y-3">
            <Field label="Customer / facility name" value={name} onChange={setName} required />
            <Field label="General phone" value={phone} onChange={setPhone} />
            <Field label="Service address" value={serviceAddress} onChange={setServiceAddress} />
            <Field label="Website" value={website} onChange={setWebsite} />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            {message && <p className="text-sm text-green-700">{message}</p>}
            <button disabled={saving || !organizationId} className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? "Saving…" : "Add customer"}
            </button>
          </form>
        </section>
      </div>
    </div>
  </main>;
}

function Field({ label, value, onChange, required = false }: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
}) {
  return <label className="block text-sm font-medium">{label}
    <input required={required} value={value} onChange={e => onChange(e.target.value)}
      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-600" />
  </label>;
}
