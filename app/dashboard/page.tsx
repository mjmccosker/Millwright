"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Customer = { id: string; name: string; general_phone: string | null; service_address: string | null };
type Job = { id: string; title: string; status: string; urgency: string; customer: { name: string } | null };

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [orgName, setOrgName] = useState("MillRight");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      router.replace("/login");
      return;
    }
    setUserEmail(userData.user.email || "");

    const { data: membership, error: membershipError } = await supabase
      .from("organization_memberships")
      .select("organization_id, role, organizations(name)")
      .eq("user_id", userData.user.id)
      .limit(1)
      .maybeSingle();

    if (membershipError || !membership) {
      setError(membershipError?.message || "Your account is not connected to an organization.");
      setLoading(false);
      return;
    }

    const org = membership.organizations as unknown as { name: string } | null;
    if (org?.name) setOrgName(org.name);

    const [customerResult, jobResult] = await Promise.all([
      supabase.from("customers").select("id, name, general_phone, service_address")
        .eq("organization_id", membership.organization_id).order("name").limit(6),
      supabase.from("jobs").select("id, title, status, urgency, customers(name)")
        .eq("organization_id", membership.organization_id)
        .not("status", "in", '("completed","cancelled")')
        .order("created_at", { ascending: false }).limit(6),
    ]);

    if (customerResult.error) setError(customerResult.error.message);
    else setCustomers(customerResult.data || []);
    if (jobResult.error) setError(jobResult.error.message);
    else setJobs((jobResult.data || []).map((j: any) => ({
      id: j.id, title: j.title, status: j.status, urgency: j.urgency,
      customer: Array.isArray(j.customers) ? j.customers[0] : j.customers,
    })));
    setLoading(false);
  }, [router]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <div className="text-xl font-bold tracking-tight">MillRight</div>
            <div className="text-xs text-slate-500">{orgName} workspace</div>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:inline">{userEmail}</span>
            <button onClick={signOut} className="text-sm font-medium text-slate-600 hover:text-slate-950">Sign out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-500">Manager workspace</p>
            <h1 className="mt-1 text-2xl font-bold">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">A starting point for customer and service activity.</p>
          </div>
          <Link href="/customers" className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">
            View customers
          </Link>
        </div>

        {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {loading ? <p className="text-sm text-slate-500">Loading workspace…</p> : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Metric label="Customers" value={customers.length.toString()} note="Recent customer records" />
              <Metric label="Outstanding jobs" value={jobs.length.toString()} note="Open and active work shown" />
              <Metric label="Signed in as" value="Manager" note="Organization access" />
            </div>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-semibold">Customers</h2>
                  <Link href="/customers" className="text-sm font-medium text-slate-600 underline">All customers</Link>
                </div>
                {customers.length === 0 ? <Empty>No customer records yet.</Empty> : (
                  <ul className="divide-y divide-slate-100">
                    {customers.map(c => <li key={c.id} className="py-3">
                      <div className="font-medium">{c.name}</div>
                      <div className="mt-1 text-xs text-slate-500">{c.service_address || c.general_phone || "No contact details entered"}</div>
                    </li>)}
                  </ul>
                )}
              </section>
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="mb-4 font-semibold">Outstanding jobs</h2>
                {jobs.length === 0 ? <Empty>No outstanding jobs yet.</Empty> : (
                  <ul className="divide-y divide-slate-100">
                    {jobs.map(j => <li key={j.id} className="py-3">
                      <div className="font-medium">{j.title}</div>
                      <div className="mt-1 text-xs text-slate-500">{j.customer?.name || "Customer"} · {j.status.replaceAll("_", " ")}</div>
                    </li>)}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="text-sm text-slate-500">{label}</div>
    <div className="mt-2 text-3xl font-bold">{value}</div>
    <div className="mt-1 text-xs text-slate-500">{note}</div>
  </section>;
}
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">{children}</p>;
}
