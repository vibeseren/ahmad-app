import { z } from "zod";
import { isWeekKey } from "./time";

/** Leere optionale Felder werden zu null. */
const optional = (schema: z.ZodType<string, string>) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(schema.nullable());

/** Kundendaten: nur das Nötigste (Datensparsamkeit). */
export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(2, "Bitte gib deinen Namen ein (mindestens 2 Zeichen).")
        .max(80, "Der Name ist zu lang (maximal 80 Zeichen)."),
    ),
  phone: optional(
    z
      .string()
      .max(30, "Die Telefonnummer ist zu lang.")
      .regex(/^\+?[0-9 ()/-]+$/, "Bitte gib eine gültige Telefonnummer ein.")
      .refine((v) => v.replace(/\D/g, "").length >= 6, "Die Telefonnummer ist zu kurz."),
  ),
  email: optional(
    z.email("Bitte gib eine gültige E-Mail-Adresse ein.").max(120, "Die E-Mail-Adresse ist zu lang."),
  ),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export type FieldErrors = Partial<Record<"name" | "phone" | "email", string>>;

export function parseCustomer(formData: FormData):
  | { ok: true; data: CustomerInput }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = customerSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  });
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof FieldErrors;
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}

/** Arbeitszeiten einer Woche, wie sie der Editor sendet. */
export const weekAvailabilitySchema = z.object({
  week: z.string().refine(isWeekKey, "Ungültige Kalenderwoche."),
  days: z
    .array(
      z.object({
        date: z.string(),
        windows: z
          .array(z.object({ startMin: z.number().int(), endMin: z.number().int() }))
          .max(12),
      }),
    )
    .max(7),
  force: z.boolean(),
});
