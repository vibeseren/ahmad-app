import type { BookingStatus } from "@/generated/prisma/enums";
import { AlertIcon, CheckIcon } from "./icons";

// ---------- Buttons ----------

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

// Große Tippflächen (mind. 48 px). Größen getrennt, damit sich keine
// Padding-Klassen widersprechen.
const BUTTON_SIZES = {
  md: "min-h-12 px-4 py-2.5 text-base",
  lg: "min-h-14 px-5 py-3 text-lg",
  icon: "size-12 shrink-0",
} as const;

const BUTTON_VARIANTS = {
  primary: "bg-stone-900 text-white active:bg-stone-700",
  secondary: "bg-white text-stone-900 ring-1 ring-inset ring-stone-300 active:bg-stone-100",
  success: "bg-emerald-600 text-white active:bg-emerald-700",
  danger: "bg-rose-600 text-white active:bg-rose-700",
  dangerOutline: "bg-white text-rose-700 ring-1 ring-inset ring-rose-300 active:bg-rose-50",
  ghost: "text-stone-600 active:bg-stone-200/60",
} as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;
export type ButtonSize = keyof typeof BUTTON_SIZES;

export function buttonClass(
  variant: ButtonVariant = "primary",
  extra = "",
  size: ButtonSize = "md",
): string {
  return `${BUTTON_BASE} ${BUTTON_SIZES[size]} ${BUTTON_VARIANTS[variant]} ${extra}`.trim();
}

// ---------- Layout ----------

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-3xl border border-stone-200 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

/** Überschrift eines Schritts, z. B. "1. Tag wählen". */
export function StepTitle({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2.5 text-lg font-semibold">
      {step && (
        <span className="grid size-7 place-items-center rounded-full bg-stone-900 text-sm text-white">
          {step}
        </span>
      )}
      {children}
    </h2>
  );
}

export function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold text-stone-900">{children}</h2>
      {hint && <span className="text-sm text-stone-500">{hint}</span>}
    </div>
  );
}

// ---------- Hinweise ----------

const ALERT_TONES = {
  info: "border-sky-200 bg-sky-50 text-sky-950",
  success: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  error: "border-rose-200 bg-rose-50 text-rose-950",
} as const;

export type AlertTone = keyof typeof ALERT_TONES;

export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: AlertTone;
  title?: string;
  children?: React.ReactNode;
}) {
  const Icon = tone === "success" ? CheckIcon : AlertIcon;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-3 rounded-2xl border px-4 py-3.5 text-base ${ALERT_TONES[tone]}`}
    >
      <Icon className="mt-0.5 size-5 shrink-0" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

// ---------- Buchungsstatus ----------

export const STATUS_META: Record<BookingStatus, { label: string; badge: string; dot: string }> = {
  REQUESTED: {
    label: "Angefragt",
    badge: "bg-amber-100 text-amber-900 ring-amber-300",
    dot: "bg-amber-400",
  },
  CONFIRMED: {
    label: "Bestätigt",
    badge: "bg-emerald-100 text-emerald-900 ring-emerald-300",
    dot: "bg-emerald-500",
  },
  PROPOSED: {
    label: "Vorschlag gesendet",
    badge: "bg-sky-100 text-sky-900 ring-sky-300",
    dot: "bg-sky-500",
  },
  DECLINED: {
    label: "Kunde wählt neu",
    badge: "bg-violet-100 text-violet-900 ring-violet-300",
    dot: "bg-violet-500",
  },
  CANCELLED: {
    label: "Abgesagt",
    badge: "bg-stone-100 text-stone-600 ring-stone-300",
    dot: "bg-stone-400",
  },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold ring-1 ring-inset ${meta.badge}`}
    >
      <span className={`size-2 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

// ---------- Formularfelder ----------

export function Field({
  label,
  name,
  error,
  hint,
  required,
  ...input
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  required?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = `feld-${name}`;
  const describedBy = error ? `${id}-fehler` : hint ? `${id}-hinweis` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-base font-medium text-stone-800">
        {label}
        {!required && <span className="font-normal text-stone-500"> (freiwillig)</span>}
      </label>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`block h-14 w-full rounded-2xl border bg-white px-4 text-lg text-stone-900 shadow-sm placeholder:text-stone-400 focus:ring-2 focus:outline-none ${
          error
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
            : "border-stone-300 focus:border-stone-900 focus:ring-stone-200"
        }`}
        {...input}
      />
      {error ? (
        <p id={`${id}-fehler`} className="text-base text-rose-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hinweis`} className="text-sm text-stone-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

// ---------- Aktionsleiste unten ----------

export function SelectionBar({
  label,
  caption = "Ausgewählt",
  children,
}: {
  label: string;
  caption?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="h-28" aria-hidden="true" />
      <div className="action-bar border-t border-stone-200 bg-white/95 px-4 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-stone-500">{caption}</p>
            <p className="truncate text-lg font-semibold">{label}</p>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
