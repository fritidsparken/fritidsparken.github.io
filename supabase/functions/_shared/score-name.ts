// Bundle this file as score-name.ts next to each leaderboard's index.ts.
// A family emoji or a character with combining marks counts as one grapheme.
const graphemes = new Intl.Segmenter("sv", { granularity: "grapheme" });

export function scoreName(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 1024) return null;
  const name = raw.trim().normalize("NFC");
  // Keep joiners, variation selectors, punctuation and spaces in the stored name.
  // Reject invalid UTF-16, control characters, direction overrides and empty labels.
  if (/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name) ||
      !/[^\p{Default_Ignorable_Code_Point}\p{White_Space}\p{M}\u2800]/u.test(name) ||
      [...name].length > 256 || [...graphemes.segment(name)].length > 20) return null;

  // Retain the children's leaderboard filter even with spaces between letters.
  // This comparison key never replaces the player's chosen display text.
  const plain = name.toLowerCase().normalize("NFKD")
    .replace(/[^\p{L}\p{N}]/gu, "").replace(/(.)\1{2,}/gu, "$1$1");
  if (/(knull|kuk|fitta|hora|bajs|pung|nigg|neger|nazist|hitler|bog|fuck|dick|bitch|porn|penis|vagina|sex|sugav|admin|moderator|fritidsparken)/i.test(plain) ||
      /^(fan|idiot|javel|javlar|skit|anus|snopp|snippa)\d*$/.test(plain)) return null;
  return name;
}
