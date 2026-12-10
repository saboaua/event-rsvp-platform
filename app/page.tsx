import Link from "next/link";
import { Logo, buttonClass } from "@/components/ui";
import { titleFontClass } from "@/lib/fonts";
import { VifolioLogo } from "@/components/vifolio-logo";
import {
  ArrowRight,
  Bell,
  CalendarPlus,
  Check,
  ClipboardList,
  EyeOff,
  Gift,
  Hash,
  ImageIcon,
  Link2,
  ListChecks,
  Lock,
  Mail,
  MessageCircle,
  Music,
  Palette,
  Pencil,
  Printer,
  QrCode,
  Shirt,
  Smartphone,
  Ticket,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react";

type Feature = { icon: typeof Check; title: string; description: string };

const groups: { id: string; eyebrow: string; title: string; text: string; features: Feature[] }[] = [
  {
    id: "invite",
    eyebrow: "Your invitation",
    title: "An invite page that looks like your event.",
    text: "Not a form with a title. Your picture, your colors, and everything guests need to know, on one page.",
    features: [
      { icon: ImageIcon, title: "Your invitation picture", description: "Upload the card or a photo. It's shrunk on your phone first, and location data is removed." },
      { icon: Palette, title: "Layouts, colors and fonts", description: "Three layouts, a color taken from your picture, and five title styles from elegant to party script." },
      { icon: MessageCircle, title: "Looks great in WhatsApp", description: "Your link shows your picture, date and place when you share it in a chat." },
      { icon: Link2, title: "Your own link name", description: "gather/e/ana-and-luis instead of random letters. Old links keep working if you change it." },
      { icon: Shirt, title: "Dress code and program", description: "Tell guests what to wear and what happens when, from ceremony to last dance." },
      { icon: Gift, title: "Gallery, registry and music", description: "Up to 8 photos with a full-screen viewer, plus buttons for your gift registry and playlist." },
    ],
  },
  {
    id: "rsvp",
    eyebrow: "RSVPs",
    title: "Ask what you need. Get the counts for free.",
    text: "Guests answer in seconds, without an account. You get answers you can hand straight to the caterer.",
    features: [
      { icon: Utensils, title: "Your own questions", description: "Meal choice, allergies, song requests, shuttle bus, or anything you write yourself." },
      { icon: UserPlus, title: "Plus-ones, by name", description: "Set how many guests each person may bring. Every plus-one can pick their own meal." },
      { icon: ListChecks, title: "Totals, ready to send", description: "Fish 12 · Chicken 9 · Vegetarian 4, counted for you as answers come in." },
      { icon: Users, title: "Capacity and deadline", description: "Set a guest limit and an RSVP deadline. Gather stops new replies when you're full." },
    ],
  },
  {
    id: "host",
    eyebrow: "Hosting",
    title: "Run it together, from your phone.",
    text: "Gather installs on your home screen and keeps you up to date as replies arrive.",
    features: [
      { icon: ClipboardList, title: "Live guest list", description: "Coming, can't go and pending in tabs. Search by name, email or confirmation number." },
      { icon: Printer, title: "Print or message guests", description: "Print the list for the door, or open a WhatsApp chat with a guest in one tap." },
      { icon: Users, title: "Team members", description: "Add co-hosts and check-in staff who already have a Gather account." },
      { icon: Bell, title: "Notifications", description: "A bell that tells you when someone replies or changes their RSVP." },
      { icon: QrCode, title: "QR code in PNG", description: "Download your event QR code to print on cards, posters or table signs." },
      { icon: Smartphone, title: "Works like an app", description: "Add it to your home screen. It opens full screen and tells you when there's an update." },
    ],
  },
];

const guestPerks: Feature[] = [
  { icon: Hash, title: "Confirmation number", description: "Shown on screen and sent by email." },
  { icon: Pencil, title: "Change my RSVP", description: "A private link to update answers or plus-ones." },
  { icon: CalendarPlus, title: "Add to calendar", description: "A calendar file for any phone or computer." },
  { icon: Ticket, title: "QR ticket, if you want", description: "A personal code for each guest, for the door." },
];

const steps = [
  ["01", "Design your invite", "Add your picture, details, program and the questions you want answered."],
  ["02", "Share one link", "Send it on WhatsApp or email, or print the QR code on your invitation."],
  ["03", "Watch the replies come in", "See who's coming, what they'll eat, and print your list for the day."],
];

export default function Home() {
  return (
    <main className="min-h-dvh overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
        <Logo size="lg" />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          <a href="#invite" className="transition hover:text-ink">Invites</a>
          <a href="#rsvp" className="transition hover:text-ink">RSVPs</a>
          <a href="#host" className="transition hover:text-ink">Hosting</a>
          <a href="#how-it-works" className="transition hover:text-ink">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={buttonClass("ghost")}>Log in</Link>
          <Link href="/signup" className={buttonClass("dark")}>Get started</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-32 lg:pt-20">
        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> New: photo gallery, program and your own RSVP questions
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-6xl lg:text-7xl">
            Beautiful invites.<span className="block text-brand-600">Effortless RSVPs.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted">
            Design an invite page with your own picture, share one link, and let Gather collect the replies, the plus-ones and the meal choices for you.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/signup" className={buttonClass("primary", "lg", "shadow-lg shadow-blue-200")}>Create your invite <ArrowRight size={17} /></Link>
            <a href="#invite" className={buttonClass("secondary", "lg")}>See what&apos;s included</a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
            <span className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Free to start</span>
            <span className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Guests need no account</span>
            <span className="flex items-center gap-2"><Check size={16} className="text-emerald-600" /> Made for phones</span>
          </div>
        </div>

        {/* Invite mockup */}
        <div className="relative mx-auto w-full max-w-sm" aria-hidden>
          <div className="absolute -right-16 -top-12 h-64 w-64 rounded-full bg-rose-100/70 blur-3xl" />
          <div className="absolute -bottom-12 -left-16 h-64 w-64 rounded-full bg-indigo-100/80 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-white bg-white shadow-soft">
            <div className="relative flex h-52 items-end bg-gradient-to-br from-rose-400 via-orange-300 to-amber-200 p-6">
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
              <div className="relative text-white">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/85">You&apos;re invited</p>
                <p className={`mt-1 text-4xl ${titleFontClass("script")}`}>Ana &amp; Luis</p>
              </div>
            </div>
            <div className="space-y-3 p-6 text-sm">
              <p className="flex items-center gap-3 text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500"><CalendarPlus size={16} /></span>Sat, July 10 · 7:00 PM</p>
              <p className="flex items-center gap-3 text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500"><Shirt size={16} /></span>Summer white</p>
              <div className="rounded-2xl bg-canvas p-4">
                <p className="text-xs font-medium text-ink">Meal choice <span className="text-rose-500">*</span></p>
                <div className="mt-2 flex gap-1.5 text-xs font-medium">
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-ink">Chicken</span>
                  <span className="rounded-full bg-rose-500 px-3 py-1.5 text-white">Fish</span>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-ink">Vegetarian</span>
                </div>
              </div>
              <div className="flex gap-2">
                <span className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-200 py-2 text-xs font-medium text-ink"><Gift size={14} /> Registry</span>
                <span className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-200 py-2 text-xs font-medium text-ink"><Music size={14} /> Playlist</span>
              </div>
              <span className="flex w-full items-center justify-center rounded-full bg-rose-500 py-3 text-sm font-semibold text-white">Send my RSVP</span>
            </div>
          </div>
          {/* Floating cards */}
          <div className="absolute -bottom-8 -left-6 hidden w-52 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-100 sm:block lg:-left-16">
            <p className="text-xs text-muted">Meal totals</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-full bg-blue-50 px-2 py-1 text-brand-700">Fish <b>12</b></span>
              <span className="rounded-full bg-blue-50 px-2 py-1 text-brand-700">Chicken <b>9</b></span>
              <span className="rounded-full bg-blue-50 px-2 py-1 text-brand-700">Veg <b>4</b></span>
            </div>
          </div>
          <div className="absolute -right-4 top-10 hidden rounded-2xl bg-ink px-4 py-3 text-white shadow-soft sm:block lg:-right-12">
            <p className="text-xs text-slate-300">Coming</p>
            <p className="text-2xl font-semibold">86 <span className="text-sm font-normal text-slate-300">people</span></p>
          </div>
        </div>
      </section>

      {/* Feature groups */}
      {groups.map((g, gi) => (
        <section key={g.id} id={g.id} className={`scroll-mt-6 py-20 sm:py-24 ${gi % 2 === 0 ? "border-y border-slate-100 bg-white" : ""}`}>
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">{g.eyebrow}</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{g.title}</h2>
              <p className="mt-4 leading-7 text-muted">{g.text}</p>
            </div>
            <div className={`mt-12 grid gap-5 sm:grid-cols-2 ${g.features.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {g.features.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-2xl border border-slate-100 bg-white p-6 transition hover:-translate-y-1 hover:shadow-soft">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-600"><Icon size={21} /></span>
                  <h3 className="mt-5 font-semibold text-ink">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ))}

      {/* For guests */}
      <section id="guests" className="px-6 pb-20 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-[2rem] bg-gradient-to-br from-brand-600 to-indigo-600 p-7 text-white sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-100">For your guests</p>
          <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">No app, no account, no password. Just tap and reply.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {guestPerks.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                <Icon size={20} className="text-blue-100" />
                <p className="mt-3 font-semibold">{title}</p>
                <p className="mt-1 text-sm leading-6 text-blue-100">{description}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-blue-100"><Mail size={16} /> Every guest gets a confirmation email with their private link.</p>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-6 px-6 pb-24 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">How it works</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">From idea to guest list in three steps.</h2>
            <p className="mt-5 max-w-lg leading-7 text-muted">Weddings, birthdays, baby showers, company events. If people need to say yes, Gather keeps track.</p>
          </div>
          <div className="space-y-5">
            {steps.map(([number, title, description]) => (
              <div key={number} className="flex gap-5 rounded-2xl bg-white p-5 shadow-sm">
                <span className="text-sm font-semibold text-brand-600">{number}</span>
                <div><h3 className="font-semibold text-ink">{title}</h3><p className="mt-1 text-sm leading-6 text-muted">{description}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section aria-labelledby="privacy-title" className="border-y border-slate-100 bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">Private by default</p>
            <h2 id="privacy-title" className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Your guest list stays yours.</h2>
          </div>
          <ul className="grid gap-4 text-sm sm:grid-cols-3">
            <li className="flex gap-3"><Lock size={18} className="mt-0.5 shrink-0 text-emerald-600" /><span className="text-muted"><b className="text-ink">Only you and your team</b> see names, emails and answers.</span></li>
            <li className="flex gap-3"><EyeOff size={18} className="mt-0.5 shrink-0 text-emerald-600" /><span className="text-muted"><b className="text-ink">&ldquo;Who&apos;s coming&rdquo; is off</b> until you turn it on, and then shows first names only.</span></li>
            <li className="flex gap-3"><Link2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /><span className="text-muted"><b className="text-ink">Invites are hidden</b> from search engines, and private links are never stored in readable form.</span></li>
          </ul>
        </div>
      </section>

      {/* Vifolio */}
      <section aria-labelledby="more-from-us" className="px-6 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-7 shadow-soft sm:p-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="flex items-center gap-3">
              <VifolioLogo className="h-9 w-auto" alt="" />
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-600">More from us</p>
            </div>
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
              <VifolioLogo className="mx-auto mb-6 h-20 w-auto drop-shadow-sm" alt="" />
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
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your next event deserves a better invite.</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-300">Picture, program, questions and guest list, ready in minutes.</p>
          <Link href="/signup" className={buttonClass("light", "lg", "mt-8")}>Create your free account <ArrowRight size={17} /></Link>
        </div>
      </section>
      <footer className="border-t border-slate-200 px-6 py-7 text-center text-xs text-muted">© {new Date().getFullYear()} Gather. Invites and RSVPs, made simpler.</footer>
    </main>
  );
}
