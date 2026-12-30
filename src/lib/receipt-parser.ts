// Best-effort extraction of expense fields from OCR'd payment-screenshot
// text (Google Pay / PhonePe / Paytm / bank UPI apps — layouts vary a lot,
// so every field here is optional and only set when a pattern is matched
// with reasonable confidence. Never guess: an unmatched field stays
// undefined so the Add Expense form simply leaves it blank for the user to
// fill in, per the "never leave a field looking confidently wrong" rule.
import { brandOf } from "@/engine/brands";
import { resolveMerchantIcon } from "./merchant-icons";

export interface ParsedReceipt {
  merchant?: string;
  amount?: number;
  /** yyyy-mm-dd */
  date?: string;
  /** HH:mm, 24-hour */
  time?: string;
  paymentMethod?: string;
  /** The bank and last digits it was paid with, e.g. "IDFC CC •• 87" */
  paidWith?: { text: string; digits: string; card: boolean };
  /** The shop's UPI ID, boiled down so a misread letter doesn't matter. Stays the same on every visit. */
  upi?: string;
  /** Whether money came in or went out, when the picture says so */
  way?: "in" | "out";
  /** The names printed after To and From */
  to?: string;
  from?: string;
  referenceId?: string;
  /** A category name (e.g. "Food") to try to match against the app's own categories — not a category id. */
  suggestedCategoryName?: string | null;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const PAYMENT_METHODS = [
  "Google Pay",
  "GPay",
  "PhonePe",
  "Paytm",
  "Amazon Pay",
  "Credit Card",
  "Debit Card",
  "Net Banking",
  "NEFT",
  "IMPS",
  "RTGS",
  "UPI",
  "Wallet",
];

// Keyword -> category name, for merchants common on Indian UPI receipts.
// Matched directly against the extracted merchant text (not routed through
// Simple Icons brand resolution, which several of these — Amazon, Flipkart —
// aren't in at all) so a suggestion doesn't silently depend on icon coverage.
const CATEGORY_BY_KEYWORD: Record<string, string> = {
  swiggy: "Food", zomato: "Food", dunzo: "Food", bigbasket: "Food",
  mcdonalds: "Food", kfc: "Food", burgerking: "Food", starbucks: "Food", cocacola: "Food",
  ubereats: "Food",
  uber: "Transport", lyft: "Transport", ola: "Transport", rapido: "Transport",
  indigo: "Travel", airindia: "Travel", airbnb: "Travel", tripadvisor: "Travel", expedia: "Travel", oyo: "Travel", bookmyshow: "Entertainment",
  amazon: "Shopping", flipkart: "Shopping", myntra: "Shopping", zara: "Shopping", uniqlo: "Shopping", ajio: "Shopping", nykaa: "Shopping",
  nike: "Shopping", adidas: "Shopping", puma: "Shopping", underarmour: "Shopping", ikea: "Shopping", ebay: "Shopping", etsy: "Shopping",
  netflix: "Entertainment", spotify: "Entertainment", youtube: "Entertainment", youtubemusic: "Entertainment", applemusic: "Entertainment", soundcloud: "Entertainment", hbo: "Entertainment", hotstar: "Entertainment",
  airtel: "Bills", jio: "Bills", vodafone: "Bills",
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function suggestCategoryName(merchant: string): string | null {
  const normalized = normalize(merchant);
  if (!normalized) return null;
  const keywords = Object.keys(CATEGORY_BY_KEYWORD).sort((a, b) => b.length - a.length);
  for (const keyword of keywords) {
    if (normalized.includes(keyword)) return CATEGORY_BY_KEYWORD[keyword];
  }
  return null;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function extractAmount(text: string): number | undefined {
  // ₹ is a rarer glyph for OCR engines to recognize reliably — it's
  // commonly dropped entirely or misread as "$", so that's treated as an
  // equally valid prefix here (this app only ever deals in INR).
  const prefixed = text.match(/(?:₹|\$|rs\.?|inr)\s*([\d][\d,]*(?:\.\d{1,2})?)/i);
  if (prefixed) {
    const value = Number(prefixed[1].replace(/,/g, ""));
    if (Number.isFinite(value) && value > 0) return value;
  }

  // Fallback: a comma-grouped number (e.g. "1,997") with no currency symbol
  // at all in front of it, which is how the amount often ends up after OCR
  // drops ₹ entirely. Comma-grouping is specific enough (UPI refs, phone
  // numbers, timestamps don't have it) to trust without a prefix.
  const grouped = text.match(/\b\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?\b/);
  if (grouped) {
    const value = Number(grouped[0].replace(/,/g, ""));
    if (Number.isFinite(value) && value > 0) return value;
  }

  return undefined;
}

export function extractDate(text: string): string | undefined {
  const monthName = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/i
  );
  if (monthName) {
    const day = Number(monthName[1]);
    const month = MONTHS[monthName[2].toLowerCase()];
    const year = Number(monthName[3]);
    if (day >= 1 && day <= 31 && month) return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  const isoDate = text.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/);
  if (isoDate && +isoDate[2] <= 12 && +isoDate[3] <= 31) return isoDate[0];

  const numeric = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})\b/);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    let year = Number(numeric[3]);
    if (year < 100) year += 2000;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  // "September 8 at 11:05 AM" — many apps only show month + day for a
  // recent transaction, with no year in sight. Assumed to be the current
  // year, since a screenshot is realistically uploaded shortly after payment.
  const monthDayOnly = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (monthDayOnly) {
    const month = MONTHS[monthDayOnly[1].toLowerCase()];
    const day = Number(monthDayOnly[2]);
    if (day >= 1 && day <= 31 && month) return recent(month, day);
  }

  // "26th Dec • 6:17 PM", again without a year
  const dayMonthOnly = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i);
  if (dayMonthOnly) {
    const day = Number(dayMonthOnly[1]);
    if (day >= 1 && day <= 31) return recent(MONTHS[dayMonthOnly[2].toLowerCase()], day);
  }

  return undefined;
}

/** A day without a year is the last time that day came round */
function recent(month: number, day: number): string {
  const now = new Date(), ahead = month > now.getMonth() + 1 || (month === now.getMonth() + 1 && day > now.getDate());
  return `${now.getFullYear() - (ahead ? 1 : 0)}-${pad2(month)}-${pad2(day)}`;
}

export function extractTime(text: string): string | undefined {
  // A phone's own status-bar clock (e.g. "10:13" at the very top of every
  // screenshot) almost never carries an am/pm suffix, while an app quoting
  // its own transaction time nearly always does ("at 11:05 AM") — so an
  // am/pm-suffixed match is preferred, and a bare HH:MM is only trusted if
  // it isn't the leading line (where the status bar clock lives).
  const withMeridiem = text.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)\b/i);
  const match = withMeridiem ?? text.match(/\n(\d{1,2}):(\d{2})\b/);
  if (!match) return undefined;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (hour > 23 || minute > 59) return undefined;
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return `${pad2(hour)}:${pad2(minute)}`;
}

function extractPaymentMethod(text: string): string | undefined {
  for (const method of PAYMENT_METHODS) {
    if (new RegExp(`\\b${method.replace(/\s+/g, "\\s*")}\\b`, "i").test(text)) return method;
  }
  return undefined;
}

function extractReferenceId(text: string): string | undefined {
  const match = text.match(
    /(?:UPI\s*(?:ref(?:erence)?\.?\s*(?:no\.?|id)|transaction\s*id)|txn\s*id|transaction\s*id|reference\s*(?:no\.?|number))\s*[:\-]?\s*([A-Za-z0-9]{6,25})/i
  );
  return match?.[1];
}

// UI chrome words that can end up looking like a capitalized "name" near the
// top of a screenshot (nav bar buttons, page furniture) — never the merchant.
const HEADER_JUNK_WORDS = new Set([
  "help", "back", "share", "done", "ok", "cancel", "home", "view", "more",
  "menu", "close", "settings", "receipt", "invoice",
]);

// Multi-word status/boilerplate phrases — these pass the "2+ capitalized
// words" bar too, so they need their own exact-match filter.
const HEADER_JUNK_PHRASES = new Set([
  "payment successful", "payment failed", "payment pending",
  "transaction successful", "transaction failed", "transaction pending",
  "paid successfully", "sent successfully", "money sent", "transfer successful", "payment completed", "transaction details",
  "past transactions", "payment method", "upi reference", "check balance",
]);

function isPlausibleMerchantText(candidate: string): boolean {
  // "Cafe 29" is a name; "672661529454" and "26 Dec 2026" are not
  if (/@/.test(candidate) || candidate.trim().length < 2 || (candidate.match(/\d/g) ?? []).length > 4) return false;
  return !/\d/.test(candidate) || (/[A-Za-z]{3}/.test(candidate) && !/\b\d{1,2}:\d{2}|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b(?:xx|bank|cc|id|no|ref)\b/i.test(candidate));
}

/**
 * Every run of Capitalized Words in `line`. A single capitalized word is
 * indistinguishable from an ordinary sentence's first word (English
 * capitalization, not a brand signal), so those are only kept when they
 * match a merchant we actually recognize; a multi-word run ("Amazon
 * India", "Axis Bank") is a much stronger signal on its own and is kept
 * regardless.
 */
function capitalizedRuns(line: string): string[] {
  const runs = line.match(/[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,3}/g) ?? [];
  return runs.filter((run) => {
    if ([...HEADER_JUNK_PHRASES].some((j) => run.toLowerCase().startsWith(j))) return false;
    const words = run.split(/\s+/);
    if (words.length > 1) return true;
    const word = words[0];
    if (word.length < 3 || HEADER_JUNK_WORDS.has(word.toLowerCase())) return false;
    return !!resolveMerchantIcon(word);
  });
}

/** The account line: "IDFC CC XX87", "HDFC Bank ••••1234", "A/c no. ending 9391" */
function extractPaidWith(text: string): ParsedReceipt["paidWith"] {
  for (const line of text.split("\n")) {
    if (/ref|utr|txn|transaction|order|mobile|phone|^\W*91\b/i.test(line)) continue;
    // Google Pay prints it plainly: "Indian Overseas Bank 9391"
    const plain = line.match(/([A-Z][A-Za-z&. ]*\bBank\b[A-Za-z&. ]*?)\s+(\d{4})\s*$/);
    if (plain) return { text: `${plain[1].trim()} •• ${plain[2]}`, digits: plain[2], card: /credit/i.test(plain[1]) };
    const m = line.match(/^(.*?)(?:[xX*•·.+°e-]{2,}|ending(?: in| with)?|no\.?)\s?(\d{2,4})\b/);
    if (!m) continue;
    const bank = m[1].replace(/[^A-Za-z ]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(?:[A-Za-z]{1,2} )(?=[A-Z]{3})/, "");
    if (!/[A-Za-z]{3}/.test(bank)) continue;
    return { text: `${bank} •• ${m[2]}`, digits: m[2], card: /\bcc\b|credit/i.test(m[1]) };
  }
  return undefined;
}

/** "swiggyupi@axb" and "zomato-order@ptys" name the shop even when its title is unreadable */
function brandFromUpiId(text: string): string | undefined {
  for (const m of text.matchAll(/([a-z0-9][a-z0-9.\-_]{2,})@[a-z]{2,}/gi)) {
    const words = m[1].replace(/[^a-z]+/gi, " ").trim(), joined = words.replace(/ /g, "");
    const b = brandOf(words) ?? brandOf(joined.replace(/(upi|online|order|orders|india|pay|payments|retail|stores?|internet|food|foods|rzp|razorpay|payu|cashfree|bd|ltd)+$/i, ""));
    if (b) return b.name;
  }
  return undefined;
}
const tidy = (s: string) => s.replace(/[\s,.-]+(?:pvt\.?|private|ltd\.?|limited|llp|inc\.?)(?:[\s.]+(?:ltd\.?|limited))?\.?$/i, "").trim();

const UPI = /([a-z0-9][a-z0-9.\-_]{2,})@[a-z]{2,}/i;

function extractUpi(text: string): string | undefined {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(UPI);
    // The payer's own ID can be on the page too
    if (!m || /\bfrom\b/i.test(lines[i]) || /^\s*from\b/i.test(lines[i - 1] ?? "")) continue;
    const id = m[1].toLowerCase(), digits = id.replace(/\D/g, "");
    return digits.length >= 8 ? digits.slice(-8) : id.replace(/[^a-z0-9]/g, "");
  }
  return undefined;
}

/** Many payment apps put the shop's name right above its UPI ID, in small print that reads well */
function titleAboveUpi(text: string): string | undefined {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean), at = lines.findIndex((l) => UPI.test(l));
  if (at < 1 || at > 7) return undefined;
  for (const l of lines.slice(Math.max(0, at - 3), at).reverse()) {
    const name = l.replace(/\s+(?:[^\sA-Za-z0-9]+\s*)*hel[pl]?\b.*$/i, "").replace(/^(?:[^A-Za-z0-9]+|[A-Za-z0-9] (?=[A-Z]))+/, "").replace(/[^A-Za-z0-9.)']+$/, "").trim();
    if (/^(?:hel|hep|elp|to|from|paid|sent)\b/i.test(name) || !/[A-Za-z]{3}/.test(name) || name.length > 40) continue;
    if (HEADER_JUNK_WORDS.has(name.toLowerCase()) || [...HEADER_JUNK_PHRASES].some((j) => name.toLowerCase().startsWith(j))) continue;
    if (/₹|[%@+=|]|\bbank\b/i.test(name) || !isPlausibleMerchantText(name)) continue;
    return name;
  }
  return undefined;
}

function extractMerchant(text: string, amount?: number): string | undefined {
  const raw = titleAboveUpi(text) ?? findMerchant(text, amount), known = raw && brandOf(tidy(raw));
  if (known) return known.name;
  const upi = brandFromUpiId(text);
  if (upi) return upi;
  // A known brand in the title, however the logo beside it was read
  for (const l of text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4)) { const b = brandOf(l); if (b) return b.name; }
  return raw && tidy(raw);
}

function findMerchant(full: string, amount?: number): string | undefined {
  // "Zepto Marketplace ₹500": the amount often sits on the same line as the shop
  const text = full.replace(/([A-Za-z]{3,})[ \t]+[^\sA-Za-z\d]?[A-Za-z]?\d[\d,]*(?:\.\d{1,2})?[ \t]*$/gm, (line, word) => {
    const n = line.replace(/^\D*/, "").replace(/[^\d.]/g, "");
    return amount === undefined || n.endsWith(String(amount)) || +n === amount ? word : line;
  });
  const labeled = text.match(/(?:paid\s*to|sent\s*to|payment\s*to)\s*[:\-]?\s*\n?\s*([A-Za-z][A-Za-z0-9&.,'\- ]{1,40}?)(?:\n|$)/i);
  if (labeled && isPlausibleMerchantText(labeled[1])) return labeled[1].trim();

  const lineStart = text.match(/^to(?:\s*[:\-]\s*|[ \t]+|\s*\n\s*)([A-Za-z][A-Za-z0-9&.,'\- ]{1,40}?)\s*$/im);
  if (lineStart && isPlausibleMerchantText(lineStart[1])) return lineStart[1].trim();

  // Fall back to the page header: many payment apps title the screen with
  // the merchant's name (e.g. "Amazon India") rather than repeating it next
  // to "Paid to", which instead shows a UPI ID/bank there. Skip a leading
  // status-bar line (phone clock, e.g. "10:13 ...") and pick the strongest
  // candidate across the next few lines — most words first, then longest —
  // so multi-word brand names beat short OCR noise from nav-bar icons.
  const firstLines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !/^\d{1,2}:\d{2}\b/.test(l))
    .slice(0, 3);

  const candidates = firstLines.flatMap(capitalizedRuns);
  candidates.sort((a, b) => b.split(/\s+/).length - a.split(/\s+/).length || b.length - a.length);
  return candidates[0];
}

/** Money in or out. The heading decides ("From Nitsa", "To Cafe 29"); if it doesn't say, the wording does. */
function extractWay(text: string): "in" | "out" | undefined {
  for (const l of text.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 10)) {
    if (/^\W*(?:(?:money |payment )?received\s+|credited\s+)?from\b[:\s]*(?:[A-Za-z]{2}|$)/i.test(l)) return "in";
    if (/^\W*(?:(?:paid|sent|payment|transferred|money sent)\s+)?to\b[:\s]*(?:[A-Za-z]{2}|$)/i.test(l)) return "out";
  }
  const got = text.search(/(?:money|payment|amount) received|received from|you(?:'ve| have)? received|credited (?:to|in|by)|been credited|refund(?:ed)? (?:to|of|processed|success|complete|credited)|cashback (?:received|credited)/i);
  const gave = text.search(/paid (?:to|success)|sent to|debited|you(?:'ve| have)? (?:paid|sent)|payment to\b/i);
  return got >= 0 && (gave < 0 || got < gave) ? "in" : gave >= 0 ? "out" : undefined;
}
const party = (text: string, word: "to" | "from") => {
  const all = [...text.matchAll(new RegExp(`^\\W*(?:[a-z ]*received\\s+)?${word}\\b[: \\t]*\\n?[ \\t]*([A-Za-z][^\\n]{1,60})`, "gim"))].map((m) => m[1].replace(/\s*\(.*$/, "").replace(/\s+[^A-Za-z\s]?\d[\d,.]*\s*$/, "").replace(/[^A-Za-z0-9.)&' ]+/g, " ").trim()).filter((x) => /[A-Za-z]{2}/.test(x) && !/^your\b/i.test(x));
  return all[0];
};

export function parseReceiptText(text: string, amount?: number): ParsedReceipt {
  const way = extractWay(text), from = party(text, "from"), to = [...text.matchAll(/^\W*to:\s*([A-Za-z][^\n]{1,60})/gim)][0]?.[1]?.trim() ?? party(text, "to");
  const merchant = way === "in" ? from : extractMerchant(text, amount);

  return {
    merchant,
    amount: extractAmount(text),
    date: extractDate(text),
    time: extractTime(text),
    paymentMethod: extractPaymentMethod(text),
    paidWith: extractPaidWith(text),
    upi: way === "in" ? undefined : extractUpi(text),
    way,
    to,
    from,
    referenceId: extractReferenceId(text),
    suggestedCategoryName: merchant ? suggestCategoryName(merchant) : null,
  };
}
