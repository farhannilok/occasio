import "server-only";

export interface Contact {
  email: string | null;
  phone: string | null;
}

/** Null until the server's settings name a way to reach the Occasio team. */
export function readContact(): Contact | null {
  const email = process.env.CONTACT_EMAIL?.trim() || null;
  const phone = process.env.CONTACT_PHONE?.trim() || null;
  return email || phone ? { email, phone } : null;
}
