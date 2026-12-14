"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import type { FormState } from "@/lib/forms";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** Formulaire relié à une Server Action, avec message d'erreur ou de succès. */
export function ActionForm({
  action,
  children,
  className = "space-y-4",
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      <FormMessage state={state} />
      {children}
    </form>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.error && !state?.success) return null;
  const error = Boolean(state.error);
  return (
    <p
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 ${
        error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"
      }`}
    >
      {error ? <AlertCircle /> : <CheckCircle2 />}
      {state.error ?? state.success}
    </p>
  );
}

export function SubmitButton({
  children,
  className = "btn-primary",
  pendingLabel,
}: {
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" />
          {pendingLabel ?? "Patientez…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Bouton qui demande confirmation avant d'envoyer son formulaire. */
export function ConfirmSubmit({
  children,
  message,
  className = "btn-danger",
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? <LoaderCircle className="animate-spin" /> : null}
      {children}
    </button>
  );
}

/** Soumet automatiquement le formulaire quand la sélection change. */
export function AutoSubmitSelect({
  name,
  defaultValue,
  children,
  label,
}: {
  name: string;
  defaultValue: string;
  children: ReactNode;
  label: string;
}) {
  const { pending } = useFormStatus();
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      aria-label={label}
      disabled={pending}
      className="input py-2 text-sm"
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      {children}
    </select>
  );
}
