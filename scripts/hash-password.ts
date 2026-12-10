// Erzeugt einen Passwort-Hash für ADMIN_PASSWORD_HASH.
//   npm run hash-password -- "mein-sicheres-passwort"

import { hashPassword } from "../src/lib/password";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Bitte ein Passwort mit mindestens 8 Zeichen angeben: npm run hash-password -- "…"');
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH="${hashPassword(password)}"`);
