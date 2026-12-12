// crypto.randomUUID() would be the usual choice, but browsers disable it on plain
// http:// pages other than localhost, such as a tablet opening the laptop's IP.
// These ids only need to be unique, not secret, so time + random is enough.
export function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
