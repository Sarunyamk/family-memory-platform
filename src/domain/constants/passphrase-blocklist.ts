// In-system blocklist only; never send a passphrase to an external service.
export const PASSPHRASE_BLOCKLIST: ReadonlySet<string> = new Set([
  "123456789012345",
  "1234567890123456",
  "12345678901234567",
  "123456789012345678",
  "12345678901234567890",
  "012345678901234",
  "0123456789012345",
  "passwordpassword",
  "passphrasepassphrase",
  "password123456789",
  "iloveyouiloveyou",
  "qwertyuiopasdfgh",
  "asdfghjklzxcvbnm",
  "letmeinletmeinletmein",
  "ourrootsourroots",
]);
