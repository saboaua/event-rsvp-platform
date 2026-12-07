"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logIn, type AuthState } from "../actions";
import { Alert, Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function LogInForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(logIn, {});
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error ? <Alert>{state.error}</Alert> : notice ? <Alert>{notice}</Alert> : null}
      <input type="hidden" name="next" value={next} />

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

      <Field label="Password" htmlFor="password" error={fe.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={!!fe.password}
          className={inputClass}
        />
      </Field>

      <SubmitButton pendingText="Logging in…" className="w-full">
        Log in
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        New to Gather?{" "}
        <Link href="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
          Create an account
        </Link>
      </p>
    </form>
  );
}
