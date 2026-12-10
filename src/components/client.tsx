"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon, LinkIcon, ShareIcon } from "./icons";
import { Alert, type AlertTone, type ButtonSize, type ButtonVariant, buttonClass } from "./ui";

/** Absende-Button, der während der Server-Aktion deaktiviert ist. */
export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  pendingText,
  ...rest
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  pendingText?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={buttonClass(variant, className, size)}
      {...rest}
    >
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

/**
 * Zweistufiger Button für folgenreiche Aktionen (z. B. Absagen):
 * erst antippen, dann bestätigen.
 */
export function ConfirmSubmit({
  label,
  confirmLabel,
  question,
  variant = "dangerOutline",
  className = "",
}: {
  label: React.ReactNode;
  confirmLabel: string;
  question: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={buttonClass(variant, className)}>
        {label}
      </button>
    );
  }
  return (
    <div className="w-full space-y-3 rounded-2xl border border-rose-400/40 bg-rose-400/10 p-4">
      <p className="text-base font-medium text-rose-100">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <SubmitButton variant="danger" pendingText="Bitte warten …">
          {confirmLabel}
        </SubmitButton>
        <button type="button" onClick={() => setAsking(false)} className={buttonClass("secondary")}>
          Nein
        </button>
      </div>
    </div>
  );
}

/** Link kopieren. */
export function CopyLink({ url, label = "Link kopieren" }: { url: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Link kopieren:", url);
    }
  }

  return (
    <button type="button" onClick={copy} className={buttonClass("secondary")}>
      {copied ? <CheckIcon className="size-5 text-emerald-400" /> : <LinkIcon className="size-5" />}
      {copied ? "Kopiert" : label}
    </button>
  );
}

const noSubscribe = () => () => {};

/** Über das Teilen-Menü des Handys versenden (z. B. WhatsApp). */
export function ShareLink({ url, text, label = "Teilen" }: { url: string; text: string; label?: string }) {
  // Server kennt navigator nicht -> erst nach dem Laden im Browser anzeigen.
  const canShare = useSyncExternalStore(
    noSubscribe,
    () => "share" in navigator,
    () => false,
  );
  if (!canShare) return null;
  return (
    <button
      type="button"
      onClick={() => navigator.share({ url, text }).catch(() => {})}
      className={buttonClass("secondary")}
    >
      <ShareIcon className="size-5" />
      {label}
    </button>
  );
}

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass("secondary")}>
      {children}
    </button>
  );
}

/**
 * Rückmeldung nach einer Aktion. Entfernt ?hinweis= / ?fehler= aus der URL,
 * damit die Meldung beim Neuladen nicht erneut erscheint.
 */
export function FlashNotice({ tone, text }: { tone: AlertTone; text: string }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("hinweis") && !url.searchParams.has("fehler")) return;
    url.searchParams.delete("hinweis");
    url.searchParams.delete("fehler");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, []);
  return <Alert tone={tone} title={text} />;
}

/** Scrollt eine Wischleiste so, dass der ausgewählte Eintrag sichtbar ist. */
export function ScrollSelectedIntoView({ stripId, selectedKey }: { stripId: string; selectedKey: string }) {
  useEffect(() => {
    const strip = document.getElementById(stripId);
    const chip = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !chip) return;
    const visible =
      chip.offsetLeft >= strip.scrollLeft &&
      chip.offsetLeft + chip.offsetWidth <= strip.scrollLeft + strip.clientWidth;
    if (!visible) strip.scrollLeft = chip.offsetLeft - 16;
  }, [stripId, selectedKey]);
  return null;
}
