"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { signUp, type AuthState } from "../actions";
import { Alert, Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function SignUpForm() {
  const [state, action] = useActionState<AuthState, FormData>(signUp, {});

  if (state.message) {
    return (
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <MailCheck size={26} />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink">Check your email</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{state.message}</p>
        <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">
          Go to log in →
        </Link>
      </div>
    );
  }

  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && <Alert>{state.error}</Alert>}

      <Field label="Your name" htmlFor="fullName" error={fe.fullName}>
        <input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          defaultValue={state.values?.fullName}
          aria-invalid={!!fe.fullName}
          className={inputClass}
        />
      </Field>

      <Field label="Email" htmlFor="email" error={fe.email}>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email}
          aria-invalid={!!fe.email}
          className={inputClass}
        />
      </Field>

      <Field label="Password" htmlFor="password" error={fe.password} hint="At least 8 characters.">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={!!fe.password}
          className={inputClass}
        />
      </Field>

      <SubmitButton pendingText="Creating account…" className="w-full">
        Create account
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </form>
  );
}
