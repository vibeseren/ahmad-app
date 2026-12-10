# Terminbuchung für den Friseursalon

Kunden scannen einen QR-Code, sehen die freien Termine und fragen selbst einen Termin an.
Du bestätigst Anfragen mit einem Tipp (✓) oder schlägst einen anderen Termin vor (✗).

Die App ist **ausschließlich fürs Handy** gemacht – für Kunden und für dich – und so
einfach wie möglich gehalten: große Tasten, wenig Text, alles mit dem Daumen bedienbar.

## So funktioniert es

**Für Kunden** (`/`, ohne Anmeldung) – drei Schritte:

1. **Tag wählen** – Wischleiste mit „Heute“, „Morgen“, … und der Zahl freier Termine
2. **Uhrzeit wählen** – freie Uhrzeiten als große Tasten, belegte sind ausgegraut
   (ohne Namen anderer Kunden)
3. **Name eingeben** (Telefon und E-Mail freiwillig) → „Termin anfragen“

Danach sieht der Kunde seine persönliche Seite (`/termin/…`): „Anfrage gesendet“,
„Termin bestätigt“ oder „Neuer Terminvorschlag“ (annehmen oder neu wählen). Er kann dort
auch absagen. Das Handy merkt sich Name und Telefon für die nächste Buchung.

**Für dich** (`/admin`, Passwort) – drei Bereiche in der Leiste unten:

- **Termine:** oben die neuen Anfragen mit **Bestätigen** und **Verschieben**, darunter der
  Kalender (Tag für Tag oder die ganze Woche). Auf eine freie Uhrzeit tippen, um selbst einen
  Termin einzutragen (z. B. wenn jemand anruft).
- **Arbeitszeiten:** pro Woche eintragen, wann du arbeitest – oder mit einem Tipp „Wie
  letzte Woche übernehmen“. Daraus entstehen automatisch die Termine (je 60 Minuten).
- **QR-Code:** PDF zum Ausdrucken und Aufhängen.

## Als App auf dem Handy

- **iPhone (Safari):** Seite öffnen → Teilen-Symbol → „Zum Home-Bildschirm“.
- **Android (Chrome):** Seite öffnen → Menü ⋮ → „App installieren“.

Für dich: **`/admin` öffnen, anmelden und dann zum Home-Bildschirm hinzufügen** – das
Symbol „Verwaltung“ startet direkt in deinem Bereich. Die Anmeldung bleibt 30 Tage gültig.

## Kosten: 0 €

| Teil | Anbieter | Kostenlos enthalten |
|---|---|---|
| App | [Netlify](https://www.netlify.com) Free | 300 Credits pro Monat, gewerbliche Nutzung erlaubt, keine Kreditkarte |
| Datenbank | [Turso](https://turso.tech) Free | 5 GB, keine Kreditkarte |
| Adresse | `https://<name>.netlify.app` | kostenlos |

- Credits verbraucht vor allem das **Veröffentlichen** (15 Credits pro neuer Version).
  Änderungen also sammeln (höchstens ca. 15 Veröffentlichungen pro Monat).
- Wird ein Limit erreicht, pausiert der Anbieter bis zum Monatsende – es entstehen
  **keine Kosten**, da keine Zahlungsdaten hinterlegt sind.
- Die Netlify-Server stehen in den USA, die **Kundendaten liegen in der EU** (Turso, Paris).

## Online stellen – Schritt für Schritt

Alles geht im Browser. Voraussetzung: Der Code liegt auf GitHub (Repository `ahmad-app`).

### 1. Datenbank bei Turso

1. <https://app.turso.tech> öffnen und mit GitHub anmelden.
2. Neue Datenbank erstellen: Name z. B. `termine`, Standort **Europa (Paris)**.
3. Kopieren: die **Database URL** (`libsql://…turso.io`) und einen neuen **Token**
   (Lesen und Schreiben).

### 2. Netlify

1. <https://app.netlify.com> öffnen und mit GitHub anmelden.
2. **Add new project → Import an existing project → GitHub** → `ahmad-app`.
3. Unter **Environment variables** eintragen:

   | Name | Wert |
   |---|---|
   | `TURSO_DATABASE_URL` | Database URL aus Schritt 1 |
   | `TURSO_AUTH_TOKEN` | Token aus Schritt 1 |
   | `SESSION_SECRET` | lange Zufallszeichenkette, mind. 32 Zeichen (z. B. aus einem Passwort-Generator) |
   | `ADMIN_PASSWORD` | dein Passwort für den Admin-Bereich |

4. **Deploy** klicken. Nach 2–3 Minuten ist die App online. Unter **Project configuration →
   Change project name** z. B. `achicutz` wählen → `https://achicutz.netlify.app`.

Die Datenbank-Tabellen legt Netlify beim Veröffentlichen automatisch an.

### 3. Loslegen

1. Am Handy `https://<name>.netlify.app/admin` öffnen, anmelden, zum Home-Bildschirm hinzufügen.
2. **Arbeitszeiten** für die nächsten Wochen eintragen.
3. **QR-Code** → PDF ausdrucken und im Salon aufhängen.
4. Einmal selbst scannen und einen Testtermin buchen.

### Später

- **Änderungen veröffentlichen:** auf GitHub pushen – Netlify baut automatisch neu.
- **Alte Daten** (älter als 90 Tage) löscht die App jede Woche automatisch
  (Netlify → Functions → `aufraeumen`).
- **Wichtig:** Es gibt keine automatischen Nachrichten an Kunden. Bestätigungen sehen Kunden
  über ihren persönlichen Link; bei Bedarf schickst du ihnen den Link (Termin antippen →
  „Per WhatsApp & Co. senden“).

## Einstellungen

In [`src/lib/config.ts`](src/lib/config.ts):

| Einstellung | Standard | Bedeutung |
|---|---|---|
| `SHOP_NAME` | „Achi Cutz“ | Name in der App und auf dem QR-Aushang |
| `IMPRESSUM_URL`, `DATENSCHUTZ_URL` | leer | Links unten auf der Kundenseite (in Deutschland Pflicht) |
| `SLOT_MINUTES` | 60 | Dauer eines Termins |
| `BOOKING_LEAD_MINUTES` | 60 | So kurzfristig können Kunden höchstens buchen |
| `WEEKS_AHEAD` | 12 | So weit im Voraus sehen Kunden Termine |
| `BOOKING_LIMIT_PER_HOUR` | 10 | Spam-Schutz: Anfragen pro Gerät/IP und Stunde |
| `DATA_RETENTION_DAYS` | 90 | Danach werden alte Buchungen gelöscht |

**Logo und Farben:** Das runde Logo liegt in `src/assets/logo.webp` (quadratisch, außen
transparent). Nach dem Austauschen `npm run logo` ausführen – das erzeugt App-Symbole,
das Vorschaubild für geteilte Links und das Logo im PDF-Aushang neu. Die Farben (Schwarz
und Gold aus dem Logo) stehen zentral in `src/app/globals.css` (`--color-…`).

## Für Entwickler

```bash
npm install
npm run setup   # .env.development + lokale Datenbank mit Testdaten (nächste Woche)
npm run dev     # http://localhost:3000 – Admin-Passwort: bitte-aendern
```

Am PC die Handy-Ansicht der Entwicklertools nutzen (Chrome: F12 → Geräte-Symbol) oder auf
dem eigenen Handy im selben WLAN die „Network“-Adresse öffnen, die `npm run dev` anzeigt.

| Befehl | Zweck |
|---|---|
| `npm test` | Tests (Slots, Kalenderwochen, Buchungslogik, Doppelbuchungen, Aufräumen) |
| `npm run lint` / `npm run typecheck` | Code-Prüfung |
| `npm run db:migrate` | Migrationen anwenden (lokal; online automatisch beim Build) |
| `npm run db:new-migration -- name` | Nach Änderung an `prisma/schema.prisma`: neue Migration |
| `npm run hash-password -- "…"` | Passwort-Hash für `ADMIN_PASSWORD_HASH` (sicherer als `ADMIN_PASSWORD`) |
| `npm run logo` | Nach Austausch von `src/assets/logo.webp`: Symbole und Vorschaubilder neu erzeugen |

**Technik:** Next.js 16 (App Router, Server Actions), TypeScript, Prisma 7 mit SQLite
(lokal Datei, online Turso), Tailwind CSS 4, Luxon (Europe/Berlin), Zod, jose
(Session-Cookie), qrcode + pdf-lib.

**Schutz vor Doppelbuchungen:** Jede Buchung, die eine Uhrzeit belegt, trägt sie in der
Spalte `Booking.heldSlot` mit **UNIQUE-Index**. Buchen mehrere Kunden gleichzeitig dieselbe
Uhrzeit, lässt die Datenbank nur eine Buchung zu; die anderen sehen „Dieser Termin wurde
gerade vergeben, bitte wähle einen anderen“. Beim Verschieben wechselt `heldSlot` in einem
einzigen UPDATE – die alte Uhrzeit wird frei, die neue ist reserviert.

```
Angefragt ──✓──> Bestätigt
Angefragt ──✗──> Vorschlag gesendet ──annehmen──> Bestätigt
                         └──ablehnen──> Kunde wählt neu ──> Angefragt
(jeder aktive Status) ──absagen──> Abgesagt
```

## Datenschutz

- Gespeichert werden nur Name (Pflicht), Telefon und E-Mail (freiwillig) und der Termin.
- Kunden sehen nie Namen anderer Kunden; der persönliche Link enthält einen zufälligen,
  nicht erratbaren Schlüssel. Admin- und Statusseiten sind für Suchmaschinen gesperrt.
- Alte Daten werden nach 90 Tagen automatisch gelöscht.
- Daten liegen bei Turso (EU, Paris), verarbeitet werden sie bei Netlify (USA): beide Dienste
  in der Datenschutzerklärung nennen und – soweit angeboten – deren Auftragsverarbeitungs-
  verträge abschließen.

## Noch nicht enthalten (später möglich)

E-Mail-/SMS-Benachrichtigungen, mehrere Dienstleistungen mit unterschiedlicher Dauer,
Online-Zahlung, Kundenkonten.
