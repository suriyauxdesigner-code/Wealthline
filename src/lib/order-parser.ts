// Reads an order page from an investment app (Groww, INDmoney, Zerodha,
// Upstox, Angel One and so on). They all show the same few facts under
// slightly different labels, so the labels are matched, not the app.
import { extractDate, extractTime } from "./receipt-parser";

export interface ParsedOrder {
  side: "Buy" | "Sell";
  name?: string;
  kind: "Mutual fund" | "Stocks" | "Gold" | "Other";
  etf?: boolean;
  currency: "INR" | "USD";
  quantity?: number;
  price?: number;
  amount?: number;
  date?: string;
  time?: string;
  app?: string;
  /** Set when the order had not gone through */
  problem?: string;
}

const LABELS: [keyof ParsedOrder, RegExp][] = [
  ["price", /(?:avg|average|executed|execution|fill(?:ed)?|traded?|buy|sell|unit|share)\.?\s*(?:buy |sell |traded? |fill |executed )?price|price (?:per|\/) ?(?:share|unit)|(?:purchase |allotted |applicable )?nav(?: price)?|avg\.? (?:cost|nav)|\brate\b/i],
  ["quantity", /(?:filled|executed|traded|total|order(?:ed)?)?\s*(?:qty|quantity)\b\.?|(?:no\.? of |number of |total )?(?:units?|shares)(?: allotted| credited| bought| sold| purchased)?\b|filled\b/i],
  ["amount", /(?:order|invested|investment|traded?|total|net|purchase|sip|redemption|payable|transaction|buy|sell)\s*(?:order )?(?:value|amount|amt|cost)|amount(?: invested| paid| debited| received)?|you (?:paid|invested|got|received)|total(?: paid)?\b|\binvested\b/i],
];
const NUMBER = /\d[\d,]*(?:\.\d+)?/;
const num = (s?: string) => { const n = s ? parseFloat(s.replace(/,/g, "")) : NaN; return Number.isFinite(n) && n > 0 ? n : undefined; };

const APPS: [RegExp, string][] = [[/groww/i, "Groww"], [/ind ?money|indstocks/i, "INDmoney"], [/zerodha|\bkite\b/i, "Zerodha"], [/upstox/i, "Upstox"], [/angel ?one/i, "Angel One"], [/kuvera/i, "Kuvera"], [/et ?money/i, "ET Money"], [/paytm money/i, "Paytm Money"], [/\bdhan\b/i, "Dhan"], [/5paisa/i, "5paisa"], [/icici ?direct/i, "ICICI Direct"], [/hdfc ?(?:sec|sky)/i, "HDFC Securities"], [/vested/i, "Vested"], [/\bcoin\b by/i, "Coin"]];

const STRONG = /avg\.?\s*(?:buy |sell )?(?:price|cost)|average price|\bnav\b|folio|units? (?:allotted|credited)|\bnse\b|\bbse\b|nasdaq|nyse|price (?:per|\/) ?(?:share|unit)|(?:filled|executed) (?:qty|quantity|price)|mutual fund|intraday|\bcnc\b|demat|us stock/i;
const WEAK = /\bbuy\b|\bbought\b|\bsell\b|\bsold\b|\bsip\b|\bqty\b|quantity|\bunits?\b|\bshares\b|invest|redeem|redemption|purchase|lump ?sum/i;
export const looksLikeOrder = (text: string) => STRONG.test(text) && WEAK.test(text);

/** Values on the label's own line, under it, or in a row beneath a row of labels */
function fields(lines: string[]): Partial<Record<keyof ParsedOrder, number>> {
  const out: Partial<Record<keyof ParsedOrder, number>> = {};
  const put = (k: keyof ParsedOrder, v?: number) => { if (v !== undefined && out[k] === undefined) out[k] = v; };
  lines.forEach((line, i) => {
    const hits = LABELS.map(([k, re]) => ({ k, m: line.match(re) })).filter((h) => h.m).map((h) => ({ k: h.k, at: h.m!.index!, end: h.m!.index! + h.m![0].length })).sort((a, b) => a.at - b.at);
    // "Order price" also holds a limit someone asked for, not what they got
    if (!hits.length || /^\W*(?:order|limit|trigger|market|current|ltp|stop)\s*price/i.test(line)) return;
    if (!/\d/.test(line)) {
      const next = lines[i + 1] ?? "", all = next.match(new RegExp(NUMBER, "g")) ?? [], words = next.replace(/\b(?:units?|shares|qty|rs|inr|usd)\b/gi, "").match(/[A-Za-z]{3,}/);
      if (words || /\d:\d|\b20\d\d\b/.test(next)) return;
      if (hits.length === 1 && all.length) put(hits[0].k, num(all[0]));
      else if (all.length === hits.length) hits.forEach((h, j) => put(h.k, num(all[j])));
      return;
    }
    hits.forEach((h, j) => {
      const part = line.slice(h.end, hits[j + 1]?.at ?? undefined), m = part.match(NUMBER);
      if (m && !/[A-Za-z]{4,}/.test(part.slice(0, m.index))) return put(h.k, num(m[0]));
      // "21 Qty", "0.25 shares"
      const before = line.slice(hits[j - 1]?.end ?? 0, h.at).match(/(\d[\d,]*(?:\.\d+)?)\s*$/);
      if (before && h.k === "quantity") put(h.k, num(before[1]));
    });
  });
  return out;
}

const KNOWN = /\b(?:etf|fund|ltd|limited|bees|index|industries|motors|bank|growth|inc|corp|technologies|energy|finance|financial|power|steel|pharma|nifty|sensex|gold|silver|services|enterprises|platforms|motor|laboratories|cement|infra\w*|solutions|systems|holdings)\b/i;
const NOT_NAME = /^\W*(?:\d{1,2}[:.]\d\d|order|request|status|success|complete|execut|placed|received|allot|pending|reject|cancel|qty|quantity|avg|average|price|amount|total|date|time|exchange|validity|market|limit|delivery|intraday|regular|list of|trades?|need|help|copy|share\b|download|invoice|folio|units?|nav\b|payment|paid|upi|sip\b|one.?time|lump|invest(?:ed|ment)?\b|product|type|transaction|charges|brokerage|tax|gst|stt|mode|account|view|repeat|done|back|day|mutual funds?$|stocks?$|us stocks?|equity|confirmed|submitted|traded|filled|from|to|debited|net|bought|sold|portfolio|explore|ref|utr|my |you |your |congrat|great)/i;

function findName(lines: string[]): string | undefined {
  let best: { s: string; v: number; i: number } | undefined;
  lines.forEach((raw, i) => {
    let s = raw.replace(/^(?:[^A-Za-z0-9]+|[A-Za-z0-9]{1,2}\s+(?=[A-Z][a-z]))+/, "").replace(/\s+(?:[>»›<v&@©®]+|[a-z])$/i, "").replace(/[^A-Za-z0-9.)]+$/, "").trim();
    const traded = /\b(?:buy|sell|bought|sold)\b/i.test(s) && !/order|type|price|qty/i.test(s);
    if (traded) s = s.replace(/\b(?:buy|sell|bought|sold|nse|bse|eq|cnc|mis|complete|executed)\b/gi, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/\s+(?:nse|bse|nasdaq|nyse)\b.*$/i, "").trim();
    if (!/[A-Za-z]{3}/.test(s) || NOT_NAME.test(s) || s.length > 70 || (s.match(/\d/g) ?? []).length > 4 || /\d{1,2}:\d\d|\b20\d\d\b/.test(s)) return;
    const v = (KNOWN.test(s) ? 6 : 0) + (traded ? 5 : 0) + Math.min(3, s.split(/\s+/).length) + (/^[A-Z0-9]/.test(s) ? 1 : -2) - i * 0.25;
    if (!best || v > best.v) best = { s, v, i };
  });
  if (!best) return undefined;
  // Fund names often run on to a second line
  const next = lines[best.i + 1]?.replace(/[^A-Za-z0-9.)( -]+/g, " ").trim() ?? "";
  if (/^(?:direct|regular|growth|plan|idcw|fund|option|index|etf)\b/i.test(next) && next.length < 40 && !/\d{3}/.test(next)) best.s += " " + next;
  return best.s.replace(/\s+/g, " ").replace(/\s*[-–]\s*$/, "");
}

/** `rupees` are amounts read beside a ₹ sign and `big` are numbers in large print; both are surer than the page text */
export function parseOrder(text: string, rupees: number[] = [], big: number[] = []): ParsedOrder | null {
  if (!looksLikeOrder(text)) return null;
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean), f = fields(lines);
  // A ₹ misread as a digit puts one in front: "2117.27" for "₹117.27"
  const sure = (v?: number) => (v === undefined ? v : rupees.find((r) => String(v) !== String(r) && String(v).length === String(r).length + 1 && String(v).endsWith(String(r))) ?? v);
  let price = sure(f.price), amount = sure(f.amount), quantity = f.quantity;
  const money = (n: number) => rupees.includes(n) || n === price || n === amount;
  if (/\bqty|[O0]t?y\b|quantity|shares|units/i.test(text) && (quantity === undefined || big.length)) {
    const b = big.find((n) => !money(n));
    // "21 Qty" in large print can come out of the page text as "210"
    if (b !== undefined && (quantity === undefined || (String(quantity) !== String(b) && String(quantity).startsWith(String(b))))) quantity = b;
  }
  if (quantity === undefined) quantity = num(text.match(/(\d[\d,]*(?:\.\d+)?)\s+(?:qty|units?|shares)\b/i)?.[1]);
  // An amount shown without a label: the one that fits the quantity and price
  const fits = (q?: number, p?: number, a?: number) => !!q && !!p && !!a && Math.abs(q * p - a) <= a * 0.03, bare = (n?: number) => (n && n >= 10 ? +String(n).slice(1) : undefined);
  if (amount === undefined) {
    const asked = lines.filter((l) => /(?:order|limit|trigger|market|ltp)\s*price/i.test(l)).join(" ").replace(/,/g, ""), rest = rupees.filter((n) => n !== price && !asked.includes(String(n))).sort((a, b) => b - a);
    amount = rest.find((r) => fits(quantity, price, r) || fits(quantity, bare(price), r)) ?? (quantity && price ? undefined : rest[0]);
  }
  // The three have to agree; if they don't, look for the one with a ₹ read as its first digit
  if (quantity && price && amount && !fits(quantity, price, amount)) { if (fits(quantity, bare(price), amount)) price = bare(price); else if (fits(quantity, price, bare(amount))) amount = bare(amount); }
  if (!quantity && price && amount) quantity = Math.round((amount / price) * 1e4) / 1e4;

  const name = findName(lines);
  if (!name && !(quantity && price)) return null;
  if (!quantity && !price && !amount) return null;
  const n = name ?? "", etf = /\betf\b|\bbees\b/i.test(n);
  const fund = !etf && (/\bfund\b/i.test(n) || (/\bnav\b|folio|mutual fund/i.test(text) && !/\bnse\b|\bbse\b/i.test(text)));
  const sell = /\bsell\b|\bsold\b|redeem|redemption|withdraw/i.test(text) && !/\bbuy\b|\bbought\b|purchase/i.test(text);
  const bad = text.match(/\b(?:order )?(rejected|cancelled|canceled|failed|pending|in progress|processing|partially)\b/i);
  return {
    side: sell ? "Sell" : "Buy", name, etf: etf || undefined,
    kind: /\bgold\b|\bsilver\b|\bsgb\b|goldbees/i.test(n) ? "Gold" : fund ? "Mutual fund" : /bitcoin|ethereum|\bbtc\b|\beth\b/i.test(n) ? "Other" : "Stocks",
    currency: /nasdaq|nyse|\busd\b|us stocks?/i.test(text) ? "USD" : "INR",
    quantity, price, amount: amount ?? undefined,
    date: extractDate(text), time: extractTime(text),
    app: APPS.find(([re]) => re.test(text))?.[1],
    problem: bad && !/success|complete|executed|allotted/i.test(text) ? bad[1].toLowerCase() : undefined,
  };
}
