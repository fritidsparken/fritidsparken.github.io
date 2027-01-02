// Bundle this file as score-name.ts next to each leaderboard's index.ts.
// A family emoji or a character with combining marks counts as one grapheme.
const graphemes = new Intl.Segmenter("sv", { granularity: "grapheme" });

// Compatibility folding is for detection only, never for the displayed name.
function hasContactDetails(name: string): boolean {
  const key = name.normalize("NFKC").toLowerCase()
    .replace(/\p{Default_Ignorable_Code_Point}|\u20e3/gu, "")
    .replace(/[\u3002\uff61]/gu, ".")
    .replace(/\(\s*at\s*\)|\[\s*at\s*\]/gu, "@")
    .replace(/\(\s*dot\s*\)|\[\s*dot\s*\]/gu, ".");

  // An @ followed by a domain-like dotted label looks like an email address,
  // even with spaces around the separators, Unicode labels or no local part.
  // A decorative @ (without a domain) remains allowed.
  if (/@\s*[\p{L}\p{N}][\p{L}\p{N}\p{M}-]*(?:\s*\.\s*[\p{L}\p{N}][\p{L}\p{N}\p{M}-]*)+/u.test(key)) return true;

  // Only fold spelled-out separators when both are present. This avoids
  // treating an ordinary phrase such as "At Home" as an address.
  if (/\s+at\s+[\p{L}\p{N}][\p{L}\p{N}\p{M}-]*\s+dot\s+[\p{L}\p{N}]/u.test(key)) return true;

  // Seven or more decimal digits connected by ordinary phone separators.
  // Test anywhere in the nickname, including after a name or emoji.
  // Short numbers (e.g. R2-D2, Svala123456, 2027) remain allowed.
  return /\p{Nd}(?:[\s().+\/\p{Pd}\u2212]*\p{Nd}){6,}/u.test(key);
}

type NameResult = { name: string; reason: null } |
  { name: null; reason: "invalid" | "contact" };

export function validateScoreName(raw: unknown): NameResult {
  const invalid = { name: null, reason: "invalid" } as const;
  if (typeof raw !== "string" || raw.length > 1024) return invalid;
  const name = raw.trim().normalize("NFC");
  if (hasContactDetails(name)) return { name: null, reason: "contact" };
  // Keep joiners, variation selectors, punctuation and spaces in the stored name.
  // Reject invalid UTF-16, control characters, direction overrides and empty labels.
  if (/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name) ||
      !/[^\p{Default_Ignorable_Code_Point}\p{White_Space}\p{M}\u2800]/u.test(name) ||
      [...name].length > 256 || [...graphemes.segment(name)].length > 20) return invalid;

  // Retain the children's leaderboard filter even with spaces between letters.
  // This comparison key never replaces the player's chosen display text.
  const plain = name.toLowerCase().normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "").replace(/(.)\1{2,}/gu, "$1$1");
  if (/(knull|kuk|fitta|hora|bajs|pung|nigg|neger|nazist|hitler|bog|fuck|dick|bitch|porn|penis|vagina|sex|sugav|admin|moderator|fritidsparken)/i.test(plain) ||
      /^(fan|idiot|javel|javlar|skit|anus|snopp|snippa)\d*$/.test(plain)) return invalid;
  return { name, reason: null };
}

// Keep the original API for any callers that only need the normalized name.
export function scoreName(raw: unknown): string | null {
  return validateScoreName(raw).name;
}
