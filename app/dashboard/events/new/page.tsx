import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createEvent } from "../actions";
import { EventForm } from "../event-form";
import { getTimeZones } from "@/lib/events/queries";
import type { EventFormValues } from "@/lib/events/schema";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = { title: "New event — Gather" };

const empty: EventFormValues = {
  title: "",
  category: "",
  description: "",
  starts_at: "",
  ends_at: "",
  timezone: "",
  venue_name: "",
  venue_address: "",
  rsvp_deadline: "",
  capacity: "",
  allow_plus_ones: false,
  max_plus_ones: "1",
  allow_guest_edits: true,
  require_ticket: false,
  slug: "",
  cover_layout: "overlay",
  theme_color: "",
  title_font: "modern",
  preview_show_location: true,
  dress_code: "",
  schedule_json: "[]",
  links_json: "[]",
  questions_json: "[]",
  show_guest_list: false,
};

export default async function NewEventPage() {
  const siteHost = new URL(await getSiteUrl()).host;
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Your events
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">Create an event</h1>
      <p className="mt-1.5 text-sm text-muted">
        Save it as a draft to finish later, or publish it to get a shareable link and QR code.
      </p>
      <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:mt-8 sm:p-8 sm:pb-0">
        <EventForm mode="create" action={createEvent} initial={empty} timeZones={getTimeZones()} cancelHref="/dashboard" siteHost={siteHost} />
      </div>
    </div>
  );
}
