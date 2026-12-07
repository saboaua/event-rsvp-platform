import type { Metadata } from "next";
import { SignUpForm } from "./signup-form";

export const metadata: Metadata = { title: "Create your account — Gather" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Create your account</h1>
      <p className="mt-2 text-sm text-muted">Start planning events and collecting RSVPs in minutes.</p>
      <div className="mt-7">
        <SignUpForm />
      </div>
    </>
  );
}
