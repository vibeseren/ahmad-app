"use server";

import { redirect } from "next/navigation";
import { clientIp } from "@/lib/auth";
import {
  BOOKING_ERROR_MESSAGES,
  acceptProposal,
  cancelByCustomer,
  declineProposal,
  rebook,
  requestBooking,
} from "@/lib/bookings";
import { BOOKING_LIMIT_PER_HOUR } from "@/lib/config";
import { withError, withNotice } from "@/lib/notice";
import { hit } from "@/lib/rate-limit";
import { type FieldErrors, parseCustomer } from "@/lib/validation";

export type BookingFormState = {
  error?: string;
  /** Termin ist nicht mehr buchbar -> Link zur Übersicht anbieten. */
  chooseOther?: boolean;
  fieldErrors?: FieldErrors;
  values?: { name: string; phone: string; email: string };
};

/** Kunde fragt einen Termin an. */
export async function bookAction(
  _prev: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  };

  // Verstecktes Feld: wird nur von Bots ausgefüllt.
  if (String(formData.get("website") ?? "") !== "") {
    return { error: "Die Anfrage konnte nicht gesendet werden.", values };
  }

  const parsed = parseCustomer(formData);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values };

  const ip = await clientIp();
  if (!hit(`buchung:${ip}`, BOOKING_LIMIT_PER_HOUR, 60 * 60 * 1000)) {
    return {
      error: "Zu viele Anfragen in kurzer Zeit. Bitte versuche es später noch einmal.",
      values,
    };
  }

  const result = await requestBooking(String(formData.get("slot") ?? ""), parsed.data);
  if (!result.ok) {
    return { error: BOOKING_ERROR_MESSAGES[result.error], chooseOther: true, values };
  }
  redirect(withNotice(`/termin/${result.value.token}`, "angefragt"));
}

function statusPath(token: string) {
  return `/termin/${encodeURIComponent(token)}`;
}

/** Kunde nimmt den Terminvorschlag an. */
export async function acceptAction(token: string) {
  const result = await acceptProposal(token);
  redirect(
    result.ok
      ? withNotice(statusPath(token), "angenommen")
      : withError(statusPath(token), result.error),
  );
}

/** Kunde lehnt den Terminvorschlag ab und wählt danach selbst einen neuen Termin. */
export async function declineAction(token: string) {
  const result = await declineProposal(token);
  redirect(
    result.ok
      ? withNotice(statusPath(token), "abgelehnt")
      : withError(statusPath(token), result.error),
  );
}

/** Kunde fragt nach einer Ablehnung einen neuen Termin an. */
export async function rebookAction(token: string, formData: FormData) {
  const slot = String(formData.get("slot") ?? "");
  const result = await rebook(token, slot);
  redirect(
    result.ok
      ? withNotice(statusPath(token), "angefragt")
      : withError(statusPath(token), result.error),
  );
}

/** Kunde sagt seinen Termin ab. */
export async function cancelAction(token: string) {
  const result = await cancelByCustomer(token);
  redirect(
    result.ok
      ? withNotice(statusPath(token), "storniert")
      : withError(statusPath(token), result.error),
  );
}
