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
  primary: "bg-gold text-on-gold active:bg-gold-dark",
  secondary: "bg-raised text-ink ring-1 ring-inset ring-line-strong active:bg-line",
  success: "bg-emerald-600 text-white active:bg-emerald-700",
  danger: "bg-rose-600 text-white active:bg-rose-700",
  dangerOutline: "bg-transparent text-rose-300 ring-1 ring-inset ring-rose-400/50 active:bg-rose-400/10",
  ghost: "text-muted active:bg-raised",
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
    <div className={`rounded-3xl border border-line bg-card ${className}`}>
      {children}
    </div>
  );
}

/** Überschrift eines Schritts, z. B. "1. Tag wählen". */
export function StepTitle({ step, children }: { step?: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-2.5 text-lg font-semibold">
      {step && (
        <span className="grid size-7 place-items-center rounded-full bg-gold text-sm text-on-gold">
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
      <h2 className="text-lg font-semibold text-ink">{children}</h2>
      {hint && <span className="text-sm text-subtle">{hint}</span>}
    </div>
  );
}

// ---------- Hinweise ----------

const ALERT_TONES = {
  info: "border-sky-400/30 bg-sky-400/10 text-sky-100",
  success: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  warning: "border-gold/40 bg-gold/10 text-amber-50",
  error: "border-rose-400/40 bg-rose-400/10 text-rose-100",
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
    badge: "bg-gold/15 text-gold-light ring-gold/40",
    dot: "bg-gold",
  },
  CONFIRMED: {
    label: "Bestätigt",
    badge: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
    dot: "bg-emerald-400",
  },
  PROPOSED: {
    label: "Vorschlag gesendet",
    badge: "bg-sky-400/15 text-sky-300 ring-sky-400/30",
    dot: "bg-sky-400",
  },
  DECLINED: {
    label: "Kunde wählt neu",
    badge: "bg-violet-400/15 text-violet-300 ring-violet-400/30",
    dot: "bg-violet-400",
  },
  CANCELLED: {
    label: "Abgesagt",
    badge: "bg-raised text-subtle ring-line-strong",
    dot: "bg-faint",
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
      <label htmlFor={id} className="block text-base font-medium text-ink">
        {label}
        {!required && <span className="font-normal text-subtle"> (freiwillig)</span>}
      </label>
      <input
        id={id}
        name={name}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`block h-14 w-full rounded-2xl border bg-raised px-4 text-lg text-ink placeholder:text-faint focus:ring-2 focus:outline-none ${
          error
            ? "border-rose-400 focus:border-rose-400 focus:ring-rose-400/30"
            : "border-line-strong focus:border-gold focus:ring-gold/30"
        }`}
        {...input}
      />
      {error ? (
        <p id={`${id}-fehler`} className="text-base text-rose-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hinweis`} className="text-sm text-subtle">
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
      <div className="action-bar border-t border-line bg-page/95 px-4 shadow-[0_-8px_24px_rgba(0,0,0,0.5)] backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-subtle">{caption}</p>
            <p className="truncate text-lg font-semibold">{label}</p>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
