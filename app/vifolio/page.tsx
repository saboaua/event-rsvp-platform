import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bell,
  Briefcase,
  CalendarCheck2,
  Camera,
  Check,
  ChevronDown,
  Coins,
  FileSpreadsheet,
  FolderKanban,
  Globe2,
  HeartHandshake,
  IdCard,
  MapPin,
  MessageCircle,
  PieChart,
  Plane,
  Receipt,
  Repeat,
  ShoppingCart,
  Smartphone,
  Sparkles,
  TicketCheck,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { DashboardMock, QuickSpendMock, ReceiptMock, SmartCartMock, TripMock } from "./mockups";

const APP_URL = "https://vifolio-woad.vercel.app/";
const PRIVACY_URL = "https://vifolio-woad.vercel.app/privacy";
const CONTACT_URL = "https://vifolio-woad.vercel.app/contact";

export const metadata: Metadata = {
  title: "Vifolio — Every trip, receipt and bill, in one place",
  description:
    "Scan receipts line by line in AWG and USD, log cash in three taps, plan trips with flights and documents, and keep bills, budgets and groceries in order. Made for Aruba.",
  alternates: { canonical: "/vifolio" },
  openGraph: {
    title: "Vifolio — Every trip, receipt and bill, in one place",
    description: "From the flight to the groceries. Vifolio keeps your travel and your household in order.",
    type: "website",
    siteName: "Vifolio",
  },
  twitter: { card: "summary_large_image", title: "Vifolio", description: "Every trip, receipt and bill, in one place." },
};

/* ---------- small building blocks ---------- */

const cta =
  "inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition active:scale-[0.98]";

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${light ? "text-blue-200" : "text-[#2864D7]"}`}>{children}</p>
  );
}

function Point({ icon: Icon, title, children }: { icon: typeof Receipt; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2864D7]">
        <Icon size={19} />
      </span>
      <div>
        <p className="font-semibold text-slate-900">{title}</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">{children}</p>
      </div>
    </li>
  );
}

function FeatureRow({
  id,
  eyebrow,
  title,
  intro,
  points,
  visual,
  flip = false,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  points: ReactNode;
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className="scroll-mt-24 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div className={flip ? "lg:order-2" : ""}>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">{intro}</p>
          <ul className="mt-8 space-y-6">{points}</ul>
        </div>
        <div className={`relative ${flip ? "lg:order-1" : ""}`}>
          <div className="absolute inset-6 -z-10 rounded-[3rem] bg-gradient-to-br from-blue-100 via-indigo-50 to-transparent blur-2xl" aria-hidden />
          {visual}
        </div>
      </div>
    </section>
  );
}

/* ---------- content ---------- */

const highlights = [
  { icon: Camera, label: "Receipts read line by line" },
  { icon: Coins, label: "AWG and USD on one receipt" },
  { icon: Zap, label: "Cash logged in three taps" },
  { icon: Plane, label: "Trips, flights and documents" },
  { icon: PieChart, label: "Budgets that include everything" },
  { icon: Smartphone, label: "Installs on iPhone and Android" },
];

const moreFeatures = [
  { icon: Wallet, title: "Bills and utilities", text: "Water, electricity, phone and internet, with a reminder before they're due." },
  { icon: Repeat, title: "Subscriptions", text: "Every subscription in one list, with what it costs you each month." },
  { icon: IdCard, title: "Documents vault", text: "Passport, ID card and driver's license, with expiry dates read from a scan." },
  { icon: Bell, title: "Reminders", text: "Weekly repeats, colours, icons and photos, like \"trash out, Sunday before 7 PM\"." },
  { icon: HeartHandshake, title: "Share with your partner", text: "A shared household, loyalty cards and trip dates, without sharing your receipts." },
  { icon: MessageCircle, title: "Telegram", text: "Send a receipt to the bot and get reminders where you already chat." },
  { icon: TicketCheck, title: "Aruba ED card helper", text: "Copy-ready answers for your re-entry card and an alert before the flight home." },
  { icon: Globe2, title: "Online orders", text: "Amazon, AliExpress and eBay orders tracked as shopping, with arrival day." },
];

const plans = [
  {
    name: "Free",
    tagline: "Everything you need to get your money in view.",
    points: [
      "Scan receipts (AI scans each month, then on-device reading)",
      "Quick spend, budgets, bills and reminders",
      "Trips, flights and documents",
      "Grocery prices and community prices",
    ],
  },
  {
    name: "Pro",
    tagline: "For households that want the full picture.",
    featured: true,
    points: [
      "More AI scans and receipt images kept longer",
      "Smart Cart: the best store for your usual cart",
      "Bill import by email and saving by Telegram chat",
      "Document expiry reminders, includes your partner",
    ],
  },
  {
    name: "Business",
    tagline: "For freelancers and small teams.",
    points: [
      "Business trips with Excel reports and receipt images",
      "Client projects, reports and accounting export",
      "Vacation and sick leave tracker",
      "More than one business; includes Pro for the owner",
    ],
  },
];

const faqs = [
  {
    q: "How do I get an account?",
    a: "Vifolio is in beta and accounts are set up by invitation. Open Vifolio and choose \"Request one\" under the sign-in form.",
  },
  {
    q: "Do I have to connect my bank?",
    a: "No. Vifolio never connects to your bank. You scan receipts, forward bills or add things by hand, so it works for cash and card alike.",
  },
  {
    q: "Which currencies does it handle?",
    a: "AWG is the home currency for groceries and household spending, and a receipt can show AWG and USD side by side. Trips keep their own currency.",
  },
  {
    q: "Who can see my data?",
    a: "Only you. A partner sees only what you choose to share. If you join community prices, only the store, the product and the price are shared, never who bought it.",
  },
  {
    q: "What happens if AI scanning is not available?",
    a: "Vifolio falls back to reading the receipt on your phone, so you can always keep scanning.",
  },
  {
    q: "How do I pay for Pro or Business?",
    a: "By bank transfer from your Aruba Bank or CMB app, following the steps on the payment page, or with Bitcoin. Prices are shown in the app.",
  },
  {
    q: "Is there an app to download?",
    a: "Add Vifolio to your home screen from Safari or Chrome and it opens full screen like an app. Store apps for iPhone and Android are planned.",
  },
];

/* ---------- page ---------- */

export default function VifolioPage() {
  return (
    <div className="min-h-dvh bg-white text-slate-900">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 pt-[var(--safe-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/vifolio" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2864D7] to-[#4F46E5] text-white">
              <Receipt size={18} />
            </span>
            <span className="text-lg">Vifolio</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex" aria-label="Vifolio">
            <a href="#receipts" className="hover:text-slate-900">Features</a>
            <a href="#business" className="hover:text-slate-900">Business</a>
            <a href="#plans" className="hover:text-slate-900">Plans</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
          </nav>
          <a href={APP_URL} className={`${cta} min-h-10 bg-slate-900 px-5 text-white hover:bg-slate-700`}>
            Open Vifolio
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 -z-10 h-[640px] bg-gradient-to-b from-blue-50 via-indigo-50/40 to-white" aria-hidden />
          <div className="absolute -right-40 -top-40 -z-10 h-[520px] w-[520px] rounded-full bg-blue-200/40 blur-3xl" aria-hidden />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#214FAE] shadow-sm">
                <Sparkles size={13} /> Now in beta · Made for Aruba
              </span>
              <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl lg:text-[4.25rem]">
                Every trip, receipt and bill,{" "}
                <span className="bg-gradient-to-r from-[#2864D7] to-[#4F46E5] bg-clip-text text-transparent">in one place.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                From the flight to the groceries. Vifolio reads your receipts line by line, counts your cash, keeps your bills and
                documents in order, and shows where your money really goes.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a href={APP_URL} className={`${cta} bg-[#2864D7] text-white shadow-lg shadow-blue-200 hover:bg-[#214FAE]`}>
                  Request an account <ArrowRight size={17} />
                </a>
                <a href="#receipts" className={`${cta} border border-slate-200 bg-white text-slate-900 hover:border-slate-300`}>
                  See what it does
                </a>
              </div>
              <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-slate-600">
                {["No bank connection needed", "Your data stays private", "Free to start"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check size={16} className="text-emerald-600" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            {/* Floating cards sit on the phone's frame, not over its screen. */}
            <div className="relative mx-auto w-[280px]">
              <DashboardMock />
              <div className="absolute -left-40 top-28 hidden w-44 rounded-2xl bg-white px-4 py-3 shadow-soft ring-1 ring-slate-100 sm:block">
                <p className="text-[11px] text-slate-500">Receipt read</p>
                <p className="text-sm font-semibold">12 lines · 3 categories</p>
              </div>
              <div className="absolute -right-36 bottom-32 hidden w-40 rounded-2xl bg-white px-4 py-3 shadow-soft ring-1 ring-slate-100 sm:block">
                <p className="text-[11px] text-slate-500">Water bill</p>
                <p className="text-sm font-semibold text-rose-600">Due in 3 days</p>
              </div>
            </div>
          </div>
        </section>

        {/* Highlights strip */}
        <section aria-label="Highlights" className="border-y border-slate-100 bg-slate-50/60">
          <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-5 px-5 py-8 sm:grid-cols-3 sm:px-8 lg:grid-cols-6">
            {highlights.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                <Icon size={18} className="shrink-0 text-[#2864D7]" />
                {label}
              </li>
            ))}
          </ul>
        </section>

        <FeatureRow
          id="receipts"
          eyebrow="Receipts"
          title="Scan once. Every line counted."
          intro="Take a photo and Vifolio reads the store, date, total, currency and every line, then files each line where it belongs."
          visual={<ReceiptMock />}
          points={
            <>
              <Point icon={Receipt} title="Line by line, not just the total">
                Pool chlorine and a T-shirt on one supermarket receipt go to Home and Shopping, not all to groceries.
              </Point>
              <Point icon={Coins} title="AWG and USD on the same ticket">
                Both amounts are kept, the way receipts in Aruba actually look.
              </Point>
              <Point icon={BadgeCheck} title="It learns your stores">
                File a store once and its next receipts file themselves.
              </Point>
            </>
          }
        />

        <FeatureRow
          id="quick-spend"
          flip
          eyebrow="Quick spend"
          title="Cash counts too."
          intro="No receipt from the food truck? Type the amount, tap a category, done. Cash finally shows up in your month."
          visual={<QuickSpendMock />}
          points={
            <>
              <Point icon={Zap} title="Three taps">
                Amount first, your most-used categories as one-tap buttons, save.
              </Point>
              <Point icon={ShoppingCart} title="Groceries without the receipt">
                Just the store and the total, kept private.
              </Point>
              <Point icon={Banknote} title="Fuel and utilities in one tap">
                Pick from the things you already set up; they group themselves.
              </Point>
            </>
          }
        />

        <FeatureRow
          id="trips"
          eyebrow="Trips"
          title="From the flight to the last receipt."
          intro="Business or holiday, each trip keeps its flights, weather, documents and spending together."
          visual={<TripMock />}
          points={
            <>
              <Point icon={Plane} title="Flights, scanned">
                Scan a boarding pass, see the flight details and add it to your calendar.
              </Point>
              <Point icon={IdCard} title="Documents linked to the trip">
                Passport, e-visa or driver&apos;s license, with an eye on expiry dates.
              </Point>
              <Point icon={TicketCheck} title="Home to Aruba, sorted">
                The ED card helper gives copy-ready answers and reminds you before your flight home.
              </Point>
            </>
          }
        />

        <FeatureRow
          id="groceries"
          flip
          eyebrow="Groceries"
          title="Know where your cart costs less."
          intro="Vifolio tracks what you pay and compares it with other stores, so the weekly shop gets cheaper."
          visual={<SmartCartMock />}
          points={
            <>
              <Point icon={ShoppingCart} title="Smart Cart">
                Builds your usual cart from what you buy and shows the best store, and whether the saving is worth the drive.
              </Point>
              <Point icon={Users} title="Community prices, privately">
                Opt in to share only store, product and price. Never your name, never your receipt.
              </Point>
              <Point icon={MapPin} title="On the map">
                Nearby stores around your home, with directions in one tap.
              </Point>
            </>
          }
        />

        {/* Everything else */}
        <section className="bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <Eyebrow>And the rest of the household</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">The little things that add up.</h2>
              <p className="mt-4 text-lg leading-8 text-slate-600">
                Your monthly budget counts receipts, cash, groceries and utilities together, so the number on the bar is the real one.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {moreFeatures.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-soft">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2864D7]">
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Business */}
        <section id="business" className="scroll-mt-24 bg-slate-900 py-20 text-white sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <Eyebrow light>For business</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Run the small business side too.</h2>
              <p className="mt-4 text-lg leading-8 text-slate-300">
                Freelancers and small teams keep work trips, client projects and time off in the same app, without mixing them with
                the household.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                { icon: Briefcase, title: "Business trips", text: "Receipts per trip, and an Excel report with the receipt images when it's time to claim." },
                { icon: FolderKanban, title: "Client projects", text: "Client details, receipts scanned straight into the project, and a spend report per project." },
                { icon: CalendarCheck2, title: "Vacation & sick leave", text: "Half days, carry-forward and national holidays that are never deducted. Free for a team of four." },
              ].map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-blue-200">
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-300">{text}</p>
                </article>
              ))}
            </div>
            <p className="mt-8 flex items-center gap-2 text-sm text-slate-400">
              <FileSpreadsheet size={16} /> Personal spending tagged to a work trip stays on the personal side, never in the business report.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>Plans</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Start free. Upgrade when it pays for itself.</h2>
              <p className="mt-4 text-lg leading-8 text-slate-600">
                Pay by bank transfer from your Aruban banking app, or with Bitcoin. Current prices are in the app.
              </p>
            </div>
            <div className="mt-14 grid gap-5 lg:grid-cols-3">
              {plans.map((p) => (
                <article
                  key={p.name}
                  className={`relative flex flex-col rounded-3xl p-7 ${
                    p.featured ? "bg-gradient-to-b from-[#2864D7] to-[#214FAE] text-white shadow-xl shadow-blue-200" : "bg-white ring-1 ring-slate-200"
                  }`}
                >
                  {p.featured && (
                    <span className="absolute -top-3 left-7 rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-amber-950">Recommended</span>
                  )}
                  <h3 className="text-xl font-semibold">{p.name}</h3>
                  <p className={`mt-1 text-sm ${p.featured ? "text-blue-100" : "text-slate-600"}`}>{p.tagline}</p>
                  <ul className="mt-6 flex-1 space-y-3 text-sm">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex gap-2.5">
                        <Check size={17} className={`mt-0.5 shrink-0 ${p.featured ? "text-blue-200" : "text-emerald-600"}`} />
                        <span className={p.featured ? "text-white" : "text-slate-700"}>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href={APP_URL}
                    className={`${cta} mt-8 w-full ${p.featured ? "bg-white text-[#214FAE] hover:bg-blue-50" : "bg-slate-900 text-white hover:bg-slate-700"}`}
                  >
                    {p.name === "Free" ? "Get started" : `See ${p.name} in the app`}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Install */}
        <section className="px-5 sm:px-8">
          <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-[2rem] bg-gradient-to-br from-blue-50 to-indigo-50 p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
            <div>
              <Eyebrow>Works like an app</Eyebrow>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">On your home screen, full screen, one tap away.</h2>
              <p className="mt-3 max-w-xl leading-7 text-slate-600">
                Open Vifolio in Safari or Chrome and add it to your home screen. It runs full screen with its own icon on iPhone and
                Android, and on your computer too.
              </p>
            </div>
            {/* A tiny home screen with the Vifolio icon on it. */}
            <div className="mx-auto w-56 rounded-[2rem] bg-white/70 p-5 shadow-sm ring-1 ring-white" aria-hidden>
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 11 }).map((_, i) => (
                  <span key={i} className="aspect-square rounded-xl bg-slate-200/80" />
                ))}
                <span className="flex flex-col items-center gap-1">
                  <span className="flex aspect-square w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#2864D7] to-[#4F46E5] text-white shadow-md ring-2 ring-white">
                    <Receipt size={16} />
                  </span>
                </span>
              </div>
              <p className="mt-3 text-center text-[11px] font-semibold text-slate-700">Vifolio on your home screen</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <div className="text-center">
              <Eyebrow>FAQ</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Questions, answered.</h2>
            </div>
            <div className="mt-12 divide-y divide-slate-200 rounded-3xl bg-white ring-1 ring-slate-200">
              {faqs.map(({ q, a }) => (
                <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                    {q}
                    <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 leading-7 text-slate-600">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-5 pb-20 sm:px-8">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#2864D7] to-[#4F46E5] px-7 py-16 text-center text-white sm:px-12">
            <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">Put your trips, receipts and bills in order.</h2>
            <p className="relative mx-auto mt-4 max-w-xl leading-7 text-blue-100">
              Vifolio is free to start. Request an account and see your month the way it really is.
            </p>
            <a href={APP_URL} className={`${cta} relative mt-8 bg-white text-[#214FAE] hover:bg-blue-50`}>
              Request an account <ArrowRight size={17} />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-100 px-5 pb-[calc(2rem+var(--safe-bottom))] pt-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} Vifolio</p>
          <nav className="flex gap-6" aria-label="Footer">
            <a href={PRIVACY_URL} className="hover:text-slate-900">Privacy</a>
            <a href={CONTACT_URL} className="hover:text-slate-900">Contact</a>
            <Link href="/" className="hover:text-slate-900">Gather</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
