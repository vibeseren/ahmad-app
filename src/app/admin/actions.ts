"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { type SaveAvailabilityResult, saveWeekAvailability } from "@/lib/availability";
import { clientIp, endAdminSession, requireAdmin, startAdminSession } from "@/lib/auth";
import {
  BOOKING_ERROR_MESSAGES,
  cancelByAdmin,
  confirmBooking,
  createBookingAsAdmin,
  proposeSlot,
} from "@/lib/bookings";
import { safeAdminPath, withError, withNotice } from "@/lib/notice";
import { isPasswordConfigured, verifyPassword } from "@/lib/password";
import { hit, isLimited, reset } from "@/lib/rate-limit";
import { isSessionSecretConfigured } from "@/lib/session";
import { slotDate, weekKeyOfDate } from "@/lib/time";
import { type FieldErrors, parseCustomer, weekAvailabilitySchema } from "@/lib/validation";

// ---------------------------------------------------------------------------
// Anmeldung
// ---------------------------------------------------------------------------

export type LoginState = { error?: string };

const MAX_LOGIN_FAILURES = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const key = `login:${await clientIp()}`;
  if (isLimited(key, MAX_LOGIN_FAILURES)) {
    return { error: "Zu viele Fehlversuche. Bitte warte 15 Minuten." };
  }
  if (!isPasswordConfigured()) {
    return { error: "Es ist kein Admin-Passwort eingerichtet (ADMIN_PASSWORD bzw. ADMIN_PASSWORD_HASH)." };
  }
  if (!isSessionSecretConfigured()) {
    return { error: "SESSION_SECRET fehlt oder ist kürzer als 32 Zeichen (Netlify-Einstellungen)." };
  }

  const password = String(formData.get("password") ?? "");
  if (!password || !verifyPassword(password)) {
    hit(key, MAX_LOGIN_FAILURES, LOGIN_LOCK_MS);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { error: "Das Passwort ist falsch." };
  }

  reset(key);
  await startAdminSession();
  redirect(safeAdminPath(formData.get("weiter")));
}

export async function logoutAction() {
  await endAdminSession();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Buchungen
// ---------------------------------------------------------------------------

/** Grüner Haken: Termin bestätigen. */
export async function confirmAction(formData: FormData) {
  await requireAdmin();
  const back = safeAdminPath(formData.get("zurueck"));
  const result = await confirmBooking(String(formData.get("id") ?? ""));
  redirect(result.ok ? withNotice(back, "bestaetigt") : withError(back, result.error));
}

/** Termin absagen (Uhrzeit wird frei). */
export async function cancelBookingAction(formData: FormData) {
  await requireAdmin();
  const back = safeAdminPath(formData.get("zurueck"));
  const result = await cancelByAdmin(String(formData.get("id") ?? ""));
  redirect(result.ok ? withNotice(back, "abgesagt") : withError(back, result.error));
}

/** Rotes X: anderen freien Termin vorschlagen. */
export async function proposeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const slot = String(formData.get("slot") ?? "");
  const result = await proposeSlot(id, slot);
  if (!result.ok) {
    redirect(withError(`/admin/buchung/${encodeURIComponent(id)}/vorschlag`, result.error));
  }
  redirect(
    withNotice(`/admin?kw=${weekKeyOfDate(slotDate(slot))}&tag=${slotDate(slot)}`, "vorgeschlagen"),
  );
}

export type NewBookingState = {
  error?: string;
  fieldErrors?: FieldErrors;
  values?: { name: string; phone: string; email: string };
};

/** Termin selbst eintragen (z. B. telefonische Buchung). */
export async function createBookingAction(
  _prev: NewBookingState,
  formData: FormData,
): Promise<NewBookingState> {
  await requireAdmin();
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  const parsed = parseCustomer(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values };

  const slot = String(formData.get("slot") ?? "");
  const result = await createBookingAsAdmin(slot, parsed.data);
  if (!result.ok) return { error: BOOKING_ERROR_MESSAGES[result.error], values };
  redirect(
    withNotice(`/admin?kw=${weekKeyOfDate(slotDate(slot))}&tag=${slotDate(slot)}`, "eingetragen"),
  );
}

// ---------------------------------------------------------------------------
// Arbeitszeiten
// ---------------------------------------------------------------------------

export async function saveAvailabilityAction(input: unknown): Promise<SaveAvailabilityResult> {
  await requireAdmin();
  const parsed = weekAvailabilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Ungültige Eingabe. Bitte Uhrzeiten prüfen." };

  const { week, days, force } = parsed.data;
  const result = await saveWeekAvailability(week, days, force);
  if (result.ok) refresh();
  return result;
}
