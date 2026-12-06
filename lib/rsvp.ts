export const DIETARY = [
  ["vegetarian", "Vegetarian"], ["vegan", "Vegan"], ["halal", "Halal"], ["gluten-free", "Gluten-free"],
  ["dairy-free", "Dairy-free"], ["nut-allergy", "Nut allergy"], ["other", "Other"],
] as const;
export const ATTENDANCE = ["yes", "maybe", "no"] as const;
/** Cookie that remembers a guest's own reply (its edit token) in their browser. */
export const rsvpCookie = (eventId: string) => `rsvp-${eventId}`;
export type Attendance = (typeof ATTENDANCE)[number];

export type RsvpInput = {
  full_name: string; email: string; phone: string | null; attendance: Attendance; party_size: number;
  guests: string[]; dietary: string[]; dietary_other: string | null; notes: string | null;
};

const str = (d: FormData, k: string) => String(d.get(k) ?? "").trim();

/**
 * Validates a guest's form submission. Never trust the browser: this is the real check, run on the server.
 * Status and party size are separate: a "no" is always party size 0 and never counts as attending.
 */
export function parseRsvp(d: FormData, maxParty: number): { error: string } | { data: RsvpInput } {
  const full_name = str(d, "full_name"), email = str(d, "email").toLowerCase(), phone = str(d, "phone");
  if (!full_name) return { error: "Enter your name." };
  if (full_name.length > 120) return { error: "That name is too long." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return { error: "Enter a valid email address." };
  if (phone.length > 30) return { error: "That phone number is too long." };

  const attendance = str(d, "attendance") as Attendance;
  if (!ATTENDANCE.includes(attendance)) return { error: "Choose whether you can come." };

  const notes = str(d, "notes");
  if (notes.length > 1000) return { error: "Keep notes under 1000 characters." };

  const base = { full_name, email, phone: phone || null, notes: notes || null };
  if (attendance === "no") {
    return { data: { ...base, attendance, party_size: 0, guests: [], dietary: [], dietary_other: null } };
  }

  const party_size = Number(str(d, "party_size") || 1);
  if (!Number.isInteger(party_size) || party_size < 1) return { error: "Enter how many people are coming." };
  if (party_size > maxParty) return { error: `You can reply for up to ${maxParty} ${maxParty === 1 ? "person" : "people"}.` };

  const guests = d.getAll("guest_name").map((g) => String(g).trim()).filter(Boolean);
  if (guests.length > party_size - 1) return { error: "You've listed more guests than your party size." };
  if (guests.some((g) => g.length > 120)) return { error: "A guest name is too long." };

  const allowed = DIETARY.map(([k]) => k as string);
  const dietary = [...new Set(d.getAll("dietary").map(String))];
  if (dietary.some((x) => !allowed.includes(x))) return { error: "Choose dietary needs from the list." };
  const other = str(d, "dietary_other");
  if (other.length > 300) return { error: "Keep dietary details under 300 characters." };

  return { data: { ...base, attendance, party_size, guests, dietary, dietary_other: dietary.includes("other") && other ? other : null } };
}
