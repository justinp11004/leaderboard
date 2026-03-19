"use client";

import { useState, useEffect } from "react";
import type { Rep } from "@/lib/types";

export default function AdminPage() {
  const [reps, setReps] = useState<Rep[]>([]);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newTeam, setNewTeam] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");

  useEffect(() => {
    fetch("/api/reps")
      .then((r) => r.json())
      .then(setReps)
      .catch(console.error);

    // Build webhook URL for display
    setWebhookUrl(`${window.location.origin}/api/webhook`);
  }, []);

  const addRep = async () => {
    if (!newName.trim()) return;
    const res = await fetch("/api/reps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        email: newEmail.trim() || null,
        team: newTeam.trim() || null,
      }),
    });
    if (res.ok) {
      const rep = await res.json();
      setReps((prev) => [...prev, rep]);
      setNewName("");
      setNewEmail("");
      setNewTeam("");
    }
  };

  const toggleActive = async (rep: Rep) => {
    const res = await fetch("/api/reps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rep.id, name: rep.name, active: !rep.active }),
    });
    if (res.ok) {
      setReps((prev) =>
        prev.map((r) =>
          r.id === rep.id ? { ...r, active: r.active ? 0 : 1 } : r
        )
      );
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <a href="/" className="text-blue-400 hover:text-blue-300 text-sm">
          &larr; Back to Leaderboard
        </a>
      </div>

      {/* Webhook Setup Info */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-8">
        <h2 className="text-lg font-semibold mb-3">GoHighLevel Webhook Setup</h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-300">
          <li>In GoHighLevel, go to <strong>Automation &rarr; Workflows</strong></li>
          <li>Create a workflow triggered by your KPI form submission</li>
          <li>Add a <strong>Webhook</strong> action with this URL:</li>
        </ol>
        <div className="mt-3 flex items-center gap-2">
          <code className="bg-gray-800 px-3 py-2 rounded text-sm text-green-400 flex-1 overflow-x-auto">
            {webhookUrl}
          </code>
          <button
            onClick={() => navigator.clipboard.writeText(webhookUrl)}
            className="px-3 py-2 bg-gray-800 rounded hover:bg-gray-700 text-sm"
          >
            Copy
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Add header <code className="text-gray-400">X-Webhook-Secret</code> with
          your secret from <code className="text-gray-400">.env.local</code>
        </p>

        <div className="mt-4 pt-4 border-t border-gray-800">
          <h3 className="text-sm font-semibold mb-2">Expected Form Fields</h3>
          <p className="text-xs text-gray-400">
            Your GHL form should include these fields (names are flexible):
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {[
              "calls_made",
              "appointments_set",
              "deals_closed",
              "revenue",
              "follow_ups",
              "proposals_sent",
            ].map((field) => (
              <span
                key={field}
                className="bg-gray-800 text-gray-300 px-2 py-1 rounded text-xs"
              >
                {field}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Add Rep */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4">Add Sales Rep</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Name *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <input
            type="email"
            placeholder="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            placeholder="Team"
            value={newTeam}
            onChange={(e) => setNewTeam(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          onClick={addRep}
          className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm font-medium transition-colors"
        >
          Add Rep
        </button>
      </div>

      {/* Reps Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <h2 className="text-lg font-semibold p-6 pb-4">Sales Reps</h2>
        <table className="w-full">
          <thead>
            <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
              <th className="text-left px-6 py-3">Name</th>
              <th className="text-left px-6 py-3">Email</th>
              <th className="text-left px-6 py-3">Team</th>
              <th className="text-left px-6 py-3">Status</th>
              <th className="text-right px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reps.map((rep) => (
              <tr
                key={rep.id}
                className="border-b border-gray-800/50 hover:bg-gray-800/30"
              >
                <td className="px-6 py-3 text-sm">{rep.name}</td>
                <td className="px-6 py-3 text-sm text-gray-400">
                  {rep.email ?? "—"}
                </td>
                <td className="px-6 py-3 text-sm text-gray-400">
                  {rep.team ?? "—"}
                </td>
                <td className="px-6 py-3">
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      rep.active
                        ? "bg-green-500/10 text-green-400"
                        : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {rep.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-3 text-right">
                  <button
                    onClick={() => toggleActive(rep)}
                    className="text-xs text-gray-400 hover:text-white transition-colors"
                  >
                    {rep.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {reps.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500 text-sm">
                  No reps yet. Add one above or they will be auto-created from webhook submissions.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
