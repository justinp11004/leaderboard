"use client";

import { useState, useEffect } from "react";
import type { Rep, QuarterlyGoal } from "@/lib/types";

export default function AdminPage() {
  const [reps, setReps] = useState<Rep[]>([]);
  const [goals, setGoals] = useState<QuarterlyGoal[]>([]);
  const [webhookUrl, setWebhookUrl] = useState("");

  // Goal form
  const [goalForm, setGoalForm] = useState({
    quarter: "",
    realized_revenue_goal: "",
    successful_close_ratio: "",
    avg_deal_size: "",
    offers_per_contract: "",
    leads_per_contract: "",
  });

  // Rep form
  const [repForm, setRepForm] = useState({ name: "", email: "", team: "", role: "" });

  useEffect(() => {
    fetch("/api/reps").then((r) => r.json()).then(setReps).catch(console.error);
    fetch("/api/goals").then((r) => r.json()).then(setGoals).catch(console.error);
    setWebhookUrl(`${window.location.origin}/api/webhook`);
  }, []);

  const submitGoal = async () => {
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quarter: goalForm.quarter,
        realized_revenue_goal: Number(goalForm.realized_revenue_goal),
        successful_close_ratio: Number(goalForm.successful_close_ratio) / 100,
        avg_deal_size: Number(goalForm.avg_deal_size),
        offers_per_contract: Number(goalForm.offers_per_contract),
        leads_per_contract: Number(goalForm.leads_per_contract),
      }),
    });
    if (res.ok) {
      const goal = await res.json();
      setGoals((prev) => [goal, ...prev.filter((g) => g.quarter !== goal.quarter)]);
      setGoalForm({ quarter: "", realized_revenue_goal: "", successful_close_ratio: "", avg_deal_size: "", offers_per_contract: "", leads_per_contract: "" });
    }
  };

  const addRep = async () => {
    if (!repForm.name.trim()) return;
    const res = await fetch("/api/reps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: repForm.name.trim(),
        email: repForm.email.trim() || null,
        team: repForm.team.trim() || null,
        role: repForm.role.trim() || null,
      }),
    });
    if (res.ok) {
      const rep = await res.json();
      setReps((prev) => [...prev, rep]);
      setRepForm({ name: "", email: "", team: "", role: "" });
    }
  };

  const toggleActive = async (rep: Rep) => {
    const res = await fetch("/api/reps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rep.id, name: rep.name, active: !rep.active }),
    });
    if (res.ok) {
      setReps((prev) => prev.map((r) => r.id === rep.id ? { ...r, active: r.active ? 0 : 1 } : r));
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <a href="/" className="text-blue-400 hover:text-blue-300 text-sm">&larr; Back to Leaderboard</a>
      </div>

      {/* Webhook Setup */}
      <Section title="GoHighLevel Webhook Setup">
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-300 mb-4">
          <li>In GoHighLevel, go to <strong>Automation &rarr; Workflows</strong></li>
          <li>Create a workflow triggered by your KPI form submission</li>
          <li>Add a <strong>Webhook</strong> action with this URL:</li>
        </ol>
        <div className="flex items-center gap-2 mb-3">
          <code className="bg-gray-800 px-3 py-2 rounded text-sm text-green-400 flex-1 overflow-x-auto">{webhookUrl}</code>
          <button onClick={() => navigator.clipboard.writeText(webhookUrl)} className="px-3 py-2 bg-gray-800 rounded hover:bg-gray-700 text-sm">Copy</button>
        </div>
        <p className="text-xs text-gray-500 mb-4">
          Add header <code className="text-gray-400">X-Webhook-Secret</code> with your secret from <code className="text-gray-400">.env.local</code>
        </p>

        <h4 className="text-sm font-semibold mb-2 text-gray-300">Expected Form Fields (names are flexible)</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            "Cold Call", "calls_made, contacts_made, follow_ups_set",
            "SMS", "sms_sent, sms_delivered, sms_positive_responses, sms_optouts",
            "Activity", "qualification_calls, offers_made, contracts_signed, revenue_contracted",
            "Direct Mail", "dm_letters_sent, dm_responses",
            "PPC", "ppc_spend, ppc_clicks, ppc_leads",
            "Closings", "deals_closed, revenue_closed",
          ].map((text, i) => (
            i % 2 === 0 ? (
              <div key={i} className="text-xs font-semibold text-gray-400 col-span-1">{text}</div>
            ) : (
              <div key={i} className="col-span-1">
                {text.split(", ").map((f) => (
                  <span key={f} className="inline-block bg-gray-800 text-gray-300 px-2 py-0.5 rounded text-xs mr-1 mb-1">{f}</span>
                ))}
              </div>
            )
          ))}
        </div>
      </Section>

      {/* Quarterly Goals (Part 1: Reverse Engineering Revenue) */}
      <Section title="Quarterly Revenue Goals (Part 1: Reverse Engineering)">
        <p className="text-xs text-gray-500 mb-4">
          Set your quarterly revenue target and the system will reverse-engineer how many leads, offers, and contracts you need weekly/monthly to hit it.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
          <Input label="Quarter (e.g. 2026-Q1)" value={goalForm.quarter} onChange={(v) => setGoalForm({ ...goalForm, quarter: v })} />
          <Input label="Realized Revenue Goal ($)" value={goalForm.realized_revenue_goal} onChange={(v) => setGoalForm({ ...goalForm, realized_revenue_goal: v })} type="number" />
          <Input label="Successful Close Ratio (%)" value={goalForm.successful_close_ratio} onChange={(v) => setGoalForm({ ...goalForm, successful_close_ratio: v })} type="number" />
          <Input label="Avg Deal Size ($)" value={goalForm.avg_deal_size} onChange={(v) => setGoalForm({ ...goalForm, avg_deal_size: v })} type="number" />
          <Input label="Offers Per Contract" value={goalForm.offers_per_contract} onChange={(v) => setGoalForm({ ...goalForm, offers_per_contract: v })} type="number" />
          <Input label="Leads Per Contract" value={goalForm.leads_per_contract} onChange={(v) => setGoalForm({ ...goalForm, leads_per_contract: v })} type="number" />
        </div>
        <button onClick={submitGoal} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium">
          Set Goal
        </button>

        {goals.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-gray-800">
                  <th className="text-left px-3 py-2">Quarter</th>
                  <th className="text-right px-3 py-2">Revenue Goal</th>
                  <th className="text-right px-3 py-2">Lock-Up Needed</th>
                  <th className="text-right px-3 py-2">Contracts</th>
                  <th className="text-right px-3 py-2">Offers/Qtr</th>
                  <th className="text-right px-3 py-2">Leads/Qtr</th>
                  <th className="text-right px-3 py-2">Offers/Wk</th>
                  <th className="text-right px-3 py-2">Contracts/Wk</th>
                </tr>
              </thead>
              <tbody>
                {goals.map((g) => (
                  <tr key={g.quarter} className="border-b border-gray-800/30">
                    <td className="px-3 py-2 font-medium">{g.quarter}</td>
                    <td className="px-3 py-2 text-right text-green-400">${g.realized_revenue_goal.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right">${Math.round(g.lockup_amount).toLocaleString()}</td>
                    <td className="px-3 py-2 text-right">{g.contracts_needed.toFixed(1)}</td>
                    <td className="px-3 py-2 text-right">{Math.round(g.quarterly_offers_needed)}</td>
                    <td className="px-3 py-2 text-right">{Math.round(g.quarterly_leads_needed)}</td>
                    <td className="px-3 py-2 text-right text-blue-400">{g.weekly_offers.toFixed(0)}</td>
                    <td className="px-3 py-2 text-right text-blue-400">{g.weekly_contracts.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* Add Rep */}
      <Section title="Sales Reps">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          <Input label="Name *" value={repForm.name} onChange={(v) => setRepForm({ ...repForm, name: v })} />
          <Input label="Email" value={repForm.email} onChange={(v) => setRepForm({ ...repForm, email: v })} />
          <Input label="Team" value={repForm.team} onChange={(v) => setRepForm({ ...repForm, team: v })} />
          <Input label="Role" value={repForm.role} onChange={(v) => setRepForm({ ...repForm, role: v })} placeholder="acquisitions, closer, etc." />
        </div>
        <button onClick={addRep} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium mb-4">
          Add Rep
        </button>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-500 uppercase border-b border-gray-800">
              <th className="text-left px-4 py-2">Name</th>
              <th className="text-left px-4 py-2">Email</th>
              <th className="text-left px-4 py-2">Team</th>
              <th className="text-left px-4 py-2">Role</th>
              <th className="text-left px-4 py-2">Status</th>
              <th className="text-right px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reps.map((rep) => (
              <tr key={rep.id} className="border-b border-gray-800/30 hover:bg-gray-800/30">
                <td className="px-4 py-2">{rep.name}</td>
                <td className="px-4 py-2 text-gray-400">{rep.email ?? "—"}</td>
                <td className="px-4 py-2 text-gray-400">{rep.team ?? "—"}</td>
                <td className="px-4 py-2 text-gray-400 capitalize">{rep.role ?? "—"}</td>
                <td className="px-4 py-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${rep.active ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                    {rep.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => toggleActive(rep)} className="text-xs text-gray-400 hover:text-white">
                    {rep.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {reps.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500 text-sm">No reps yet.</td></tr>
            )}
          </tbody>
        </table>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
      <h2 className="text-lg font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Input({
  label, value, onChange, type = "text", placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
      />
    </div>
  );
}
