// Illustrative product previews for the Vifolio page, drawn with HTML/CSS so they stay sharp
// on every screen. Figures are sample data, not real user data.
import { Bell, Camera, CheckCircle2, Coffee, Fuel, Plane, Plus, ShoppingCart, Sun, Utensils, Wrench } from "lucide-react";
import type { ReactNode } from "react";

export function PhoneFrame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-[280px] rounded-[2.75rem] border-[10px] border-slate-900 bg-slate-900 shadow-[0_40px_80px_-20px_rgba(15,23,42,0.45)] ${className}`}>
      <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" aria-hidden />
      <div className="overflow-hidden rounded-[2.1rem] bg-[#F5F7FB]">{children}</div>
    </div>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px]">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {value} / {max}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-slate-200">
        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}

/** Hero: the Personal dashboard. */
export function DashboardMock() {
  return (
    <PhoneFrame>
      <div className="px-4 pb-3 pt-9">
        <p className="text-[10px] text-slate-500">Good morning</p>
        <p className="text-sm font-semibold text-slate-900">Your month so far</p>

        <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex items-baseline justify-between">
            <p className="text-[10px] font-medium text-slate-500">Budget · December</p>
            <p className="text-[10px] text-slate-500">AWG</p>
          </div>
          <p className="mt-0.5 text-lg font-semibold text-slate-900">
            2,140 <span className="text-xs font-normal text-slate-400">of 3,200</span>
          </p>
          <div className="mt-2 space-y-2">
            <Bar label="Groceries" value={612} max={900} color="bg-emerald-500" />
            <Bar label="Food" value={318} max={400} color="bg-amber-500" />
            <Bar label="Utilities" value={540} max={650} color="bg-sky-500" />
          </div>
        </div>

        <div className="mt-2.5 rounded-2xl bg-gradient-to-br from-[#2864D7] to-[#4F46E5] p-3 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-medium text-blue-100">Next trip · in 6 days</p>
            <Sun size={14} className="text-amber-200" />
          </div>
          <p className="mt-1 text-sm font-semibold">Miami</p>
          <p className="text-[10px] text-blue-100">Flight 8:15 AM · 29° / 24°</p>
        </div>

        <div className="mt-2.5 rounded-2xl bg-white p-3 shadow-sm">
          <p className="text-[10px] font-medium text-slate-500">Reminders</p>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-800">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
              <Bell size={11} />
            </span>
            Trash out · Sunday before 7 PM
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-800">
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-rose-50 text-rose-600">
              <Bell size={11} />
            </span>
            Water bill due Friday
          </div>
        </div>
      </div>
      <div className="flex items-end justify-around border-t border-slate-200 bg-white px-3 pb-3 pt-2 text-[9px] text-slate-500">
        <span className="font-semibold text-[#2864D7]">Home</span>
        <span>Personal</span>
        <span className="-mt-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#2864D7] text-white shadow-lg">
          <Plus size={18} />
        </span>
        <span>Business</span>
        <span>More</span>
      </div>
    </PhoneFrame>
  );
}

/** Receipt read line by line, AWG and USD. */
export function ReceiptMock() {
  const lines = [
    ["Chicken breast 1kg", "Food → Groceries", "18.95"],
    ["Pool chlorine tabs", "Home → Pool", "42.50"],
    ["Kids T-shirt", "Shopping → Clothing", "24.00"],
    ["Garden hose 15m", "Home → Garden", "31.75"],
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 shadow-soft ring-1 ring-slate-100">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2864D7]">
          <Camera size={18} />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Receipt read</p>
          <p className="text-xs text-slate-500">Supermarket · Today, 10:42</p>
        </div>
        <span className="ml-auto flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
          <CheckCircle2 size={12} /> 4 lines
        </span>
      </div>
      <ul className="mt-4 divide-y divide-slate-100">
        {lines.map(([name, cat, amt]) => (
          <li key={name} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm text-slate-900">{name}</p>
              <p className="text-[11px] font-medium text-[#2864D7]">{cat}</p>
            </div>
            <p className="text-sm font-medium tabular-nums text-slate-900">{amt}</p>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
        <span className="text-xs text-slate-500">Total</span>
        <span className="text-sm font-semibold tabular-nums text-slate-900">
          AWG 117.20 <span className="font-normal text-slate-400">· USD 65.47</span>
        </span>
      </div>
    </div>
  );
}

/** Quick spend: amount first, top categories as one tap. */
export function QuickSpendMock() {
  const chips = [
    { Icon: Utensils, label: "Eating out", on: true },
    { Icon: Coffee, label: "Coffee" },
    { Icon: Fuel, label: "Fuel" },
    { Icon: ShoppingCart, label: "Groceries" },
    { Icon: Wrench, label: "House" },
    { Icon: Plus, label: "More" },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 shadow-soft ring-1 ring-slate-100">
      <p className="text-center text-xs font-medium text-slate-500">Quick spend · Cash</p>
      <p className="mt-2 text-center text-5xl font-semibold tracking-tight text-slate-900">
        <span className="text-2xl text-slate-400">AWG </span>14.50
      </p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {chips.map(({ Icon, label, on }) => (
          <span
            key={label}
            className={`flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-[11px] font-medium ${
              on ? "bg-[#2864D7] text-white" : "bg-slate-50 text-slate-700"
            }`}
          >
            <Icon size={18} />
            {label}
          </span>
        ))}
      </div>
      <span className="mt-4 flex h-11 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">Save</span>
    </div>
  );
}

/** Trip with flight, weather and documents. */
export function TripMock() {
  return (
    <div className="mx-auto w-full max-w-sm space-y-3">
      <div className="rounded-3xl bg-gradient-to-br from-[#2864D7] to-[#4F46E5] p-5 text-white shadow-soft">
        <p className="text-xs font-medium text-blue-100">Business trip · 12 – 15 Jan</p>
        <p className="mt-1 text-2xl font-semibold">Panama City</p>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/15 p-3">
          <Plane size={18} />
          <div className="text-sm">
            <p className="font-semibold">AUA → PTY · 08:15</p>
            <p className="text-xs text-blue-100">Boarding pass scanned · Added to calendar</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <p className="text-[11px] font-medium text-slate-500">Documents</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">Passport</p>
          <p className="text-[11px] text-emerald-600">Valid until 2031</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <p className="text-[11px] font-medium text-slate-500">Spent on trip</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">USD 486</p>
          <p className="text-[11px] text-slate-500">9 receipts</p>
        </div>
      </div>
    </div>
  );
}

/** Smart Cart: best store for your usual cart. */
export function SmartCartMock() {
  const stores = [
    { name: "Store A", total: "186.40", save: "Best price", best: true },
    { name: "Store B", total: "194.15", save: "+7.75" },
    { name: "Store C", total: "201.90", save: "+15.50" },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-3xl bg-white p-5 shadow-soft ring-1 ring-slate-100">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">Your usual cart · 24 items</p>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">Pro</span>
      </div>
      <ul className="mt-4 space-y-2">
        {stores.map((s) => (
          <li
            key={s.name}
            className={`flex items-center justify-between rounded-2xl px-4 py-3 ${s.best ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-slate-50"}`}
          >
            <span className="text-sm font-medium text-slate-900">{s.name}</span>
            <span className="text-right">
              <span className="block text-sm font-semibold tabular-nums text-slate-900">AWG {s.total}</span>
              <span className={`block text-[11px] ${s.best ? "font-semibold text-emerald-700" : "text-slate-500"}`}>{s.save}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-[11px] text-slate-500">Driving cost included · Tap a store for directions</p>
    </div>
  );
}
