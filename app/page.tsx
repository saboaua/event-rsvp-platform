import Link from "next/link";
import { Logo, buttonClass } from "@/components/ui";
import { ArrowRight, Check, ClipboardList, Download, QrCode, ShieldCheck, Users } from "lucide-react";

const features = [
  { icon: QrCode, title: "One QR code for every event", description: "Share a simple event link or QR code so guests can open the RSVP page instantly." },
  { icon: Users, title: "Guest list without the hassle", description: "Collect responses, manage plus-ones, and see your expected headcount in one place." },
  { icon: ClipboardList, title: "Smooth event check-in", description: "Give each attendee a personal QR ticket and scan it at the entrance." },
  { icon: Download, title: "Reports ready when you are", description: "Export guest and attendee lists for planning and event-day operations." },
];

const steps = [
  ["01", "Create your event", "Add the details, set your RSVP deadline, and choose your guest options."],
  ["02", "Share your event QR", "Send your event link through WhatsApp, email, or a printed invitation."],
  ["03", "Welcome your guests", "Track responses, export your list, and scan individual QR tickets at the door."],
];

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <Logo size="lg" />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          <a href="#features" className="transition hover:text-ink">Features</a>
          <a href="#how-it-works" className="transition hover:text-ink">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={buttonClass("ghost")}>Log in</Link>
          <Link href="/signup" className={buttonClass("dark")}>Get started</Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-32 lg:pt-24">
        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Event planning, made simpler
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-6xl lg:text-7xl">
            Every guest.<span className="block text-brand-600">Every detail.</span>All together.
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted">
            Create an event, share one QR code, and bring RSVPs, guest lists, and event-day check-in together in one simple place.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className={buttonClass("primary", "lg", "shadow-lg shadow-blue-200")}>Start planning <ArrowRight size={17} /></Link>
            <a href="#features" className={buttonClass("secondary", "lg")}>Explore features</a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
            <span className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Guests need no account</span>
            <span className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Built for every event</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-blue-100/70 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-indigo-100/80 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white bg-white p-5 shadow-soft sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div><p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Event overview</p><h2 className="mt-1 text-xl font-semibold text-ink">Summer Celebration</h2></div>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Published</span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-canvas p-4"><p className="text-xs text-muted">Invited</p><p className="mt-2 text-2xl font-semibold text-ink">120</p></div>
              <div className="rounded-2xl bg-blue-50 p-4"><p className="text-xs text-brand-700">Accepted</p><p className="mt-2 text-2xl font-semibold text-brand-700">86</p></div>
              <div className="rounded-2xl bg-amber-50 p-4"><p className="text-xs text-amber-700">Pending</p><p className="mt-2 text-2xl font-semibold text-amber-800">34</p></div>
            </div>
            <div className="mt-6 rounded-2xl border border-slate-100 p-4">
              <div className="flex items-center justify-between">
                <div><p className="font-semibold text-ink">Event RSVP page</p><p className="mt-1 text-xs text-muted">gather.app/e/summer-celebration</p></div>
                <div className="rounded-xl bg-blue-50 p-2.5 text-brand-600"><QrCode size={22} /></div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-canvas p-3">
                <div className="grid h-16 w-16 grid-cols-4 gap-1 rounded-lg bg-white p-2">
                  {Array.from({ length: 16 }).map((_, i) => <span key={i} className={((i * 7 + 3) % 5 < 2 || [0, 3, 12, 15].includes(i)) ? "rounded-sm bg-ink" : "rounded-sm bg-slate-100"} />)}
                </div>
                <div><p className="text-sm font-semibold text-ink">Scan to RSVP</p><p className="mt-1 text-xs leading-5 text-muted">Guests open the page and respond in seconds.</p></div>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-muted"><ShieldCheck size={16} className="text-emerald-600" /> Guest details protected</span><span className="font-semibold text-brand-600">Guest management <ArrowRight size={14} className="ml-1 inline" /></span></div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-slate-100 bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">Everything in one place</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">From the first invite to the final check-in.</h2>
            <p className="mt-4 leading-7 text-muted">Spend less time managing lists and more time making the event memorable.</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => <article key={title} className="rounded-2xl border border-slate-100 bg-white p-6 transition hover:-translate-y-1 hover:shadow-soft"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-600"><Icon size={21} /></span><h3 className="mt-5 font-semibold text-ink">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{description}</p></article>)}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-24 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">Simple by design</p><h2 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">A smoother experience for hosts and guests.</h2><p className="mt-5 max-w-lg leading-7 text-muted">Organizers stay in control while guests get a fast, mobile-friendly way to respond. No guest account or app download required.</p></div>
          <div className="space-y-5">
            {steps.map(([number, title, description]) => <div key={number} className="flex gap-5 rounded-2xl bg-white p-5 shadow-sm"><span className="text-sm font-semibold text-brand-600">{number}</span><div><h3 className="font-semibold text-ink">{title}</h3><p className="mt-1 text-sm leading-6 text-muted">{description}</p></div></div>)}
          </div>
        </div>
      </section>

      <section aria-labelledby="more-from-us" className="px-6 pb-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-7 shadow-soft sm:p-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">More from us</p>
            <h2 id="more-from-us" className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Meet Vifolio: every trip, receipt and bill, in one place.
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-muted">
              Scan receipts line by line in AWG and USD, log cash in three taps, and keep trips, bills, budgets and groceries in order.
            </p>
            <ul className="mt-6 grid gap-3 text-sm text-ink sm:grid-cols-2">
              {["Receipts read line by line", "Cash counted too", "Trips with flights and documents", "Budgets that include everything"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> {t}</li>
              ))}
            </ul>
            <Link href="/vifolio" className={buttonClass("primary", "lg", "mt-8")}>Discover Vifolio <ArrowRight size={17} /></Link>
          </div>
          <div className="relative hidden sm:block" aria-hidden>
            <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-indigo-100 blur-3xl" />
            <div className="relative mx-auto max-w-xs space-y-3">
              <div className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-100">
                <p className="text-xs text-muted">Receipt read · 4 lines</p>
                <p className="mt-1 text-sm font-semibold text-ink">AWG 117.20 <span className="font-normal text-muted">· USD 65.47</span></p>
              </div>
              <div className="ml-8 rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-600 p-4 text-white shadow-soft">
                <p className="text-xs text-blue-100">Next trip · in 6 days</p>
                <p className="mt-1 text-sm font-semibold">Miami · Flight 8:15 AM</p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-100">
                <p className="text-xs text-muted">Budget · December</p>
                <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 w-2/3 rounded-full bg-emerald-500" /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="get-started" className="px-6 pb-20 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] bg-ink px-7 py-14 text-center text-white sm:px-12">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Make every event easier to manage.</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">A single place for invitations, RSVPs, guest lists, and event-day attendance.</p>
          <Link href="/signup" className={buttonClass("light", "lg", "mt-8")}>Create your free account <ArrowRight size={17} /></Link>
        </div>
      </section>
      <footer className="border-t border-slate-200 px-6 py-7 text-center text-xs text-muted">© {new Date().getFullYear()} Gather. Event management, made simpler.</footer>
    </main>
  );
}
