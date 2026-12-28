export type Sms = { id: string; sender: string; body: string; time: number };

export type Payment = {
  id: string;
  time: number;
  amount: number;
  way: 'out' | 'in';
  how: 'UPI' | 'Card' | 'ATM' | 'Bank transfer' | 'Auto-pay' | 'Other';
  /** The shop or person, or null when the message doesn't say */
  who: string | null;
  last4: string | null;
  bank: string;
  ref: string | null;
  balance: number | null;
};

export type Result =
  | { kind: 'payment'; sms: Sms; payment: Payment }
  /** Looks like it is about money, but the details couldn't be read */
  | { kind: 'unsure'; sms: Sms; why: string }
  | { kind: 'skip'; sms: Sms; why: string };

const BANKS: [RegExp, string][] = [
  [/HDFC/, 'HDFC Bank'], [/IDFC/, 'IDFC FIRST Bank'], [/ICICI/, 'ICICI Bank'], [/SBI|CBSSBI/, 'State Bank of India'],
  [/AXIS/, 'Axis Bank'], [/KOTAK/, 'Kotak Mahindra Bank'], [/IOB/, 'Indian Overseas Bank'], [/CANBNK|CANARA/, 'Canara Bank'],
  [/PNB/, 'Punjab National Bank'], [/BOB|BARODA/, 'Bank of Baroda'], [/UNION|UBOI/, 'Union Bank of India'],
  [/INDBNK|INDIANBK/, 'Indian Bank'], [/YESB/, 'Yes Bank'], [/FEDBNK|FEDERAL/, 'Federal Bank'], [/INDUS/, 'IndusInd Bank'],
  [/PAYTM/, 'Paytm'], [/AUBANK|AUBSMS/, 'AU Small Finance Bank'], [/ONECRD|ONECARD/, 'OneCard'], [/AMEX/, 'American Express'],
];

export const bankOf = (sms: Sms): string => {
  const s = sms.sender.toUpperCase();
  return (BANKS.find(([r]) => r.test(s)) ?? BANKS.find(([r]) => r.test(sms.body.toUpperCase())))?.[1] ?? sms.sender;
};

const num = (s: string) => Number(s.replace(/,/g, ''));
const CUR = '(?:rs\\.?|inr|₹)\\s*';
const AMT = '(\\d[\\d,]*(?:\\.\\d{1,2})?)';

const SKIP: [RegExp, string][] = [
  [/\botp\b|one[- ]time (?:password|code)|verification code|do not share|don'?t share/i, 'One-time code'],
  [/\bdeclined\b|\bfailed\b|unsuccessful|could not be (?:processed|completed)|insufficient (?:funds|balance)/i, 'Payment that failed'],
  [/has requested|requesting (?:money|payment)|collect request|requested money/i, 'Request for money'],
  [/will be (?:auto-?)?(?:debited|deducted|charged)|is due|due (?:on|date|by)|total due|min(?:imum)? (?:amt|amount) due|statement (?:is|for|has)|e-?mandate.*(?:registered|created)/i, 'Reminder or statement'],
  [/pre-?approved|apply now|\boffer\b|cashback (?:up ?to|of up)|eligible for|personal loan of|click here|win\b.*prize|limit (?:increase|enhance)/i, 'Advert'],
];

const OUT = /\b(?:debited|debit|sent|spent|paid|withdrawn|withdrawal|purchase|deducted|transferred|charged|trf to|txn of)\b/i;
const IN = /\b(?:credited|received|deposited|refund(?:ed)?|reversed)\b/i;

/** Finds the amount that moved, never the balance or the card limit */
const amountOf = (t: string): number | null => {
  const clean = t.replace(new RegExp(`(?:avl|avbl|avail(?:able)?|a/?c|clr|clear|total|closing|curr(?:ent)?)?\\.?\\s*(?:bal(?:ance)?|lmt|limit)\\b[^\\d]{0,20}${AMT}`, 'gi'), ' ');
  const m =
    clean.match(new RegExp(CUR + AMT, 'i')) ??
    // SBI leaves out the currency: "debited by 120.00"
    clean.match(new RegExp(`(?:debited|credited)\\s+(?:by|for|with)\\s+${AMT}`, 'i'));
  const v = m ? num(m[1]) : NaN;
  return v > 0 ? v : null;
};

const STOP = `(?=\\s+(?:on|via|ref|refno|upi|for|avl|avbl|using|dated|not you|if not|towards|is|has|from|date|at)\\b|\\s*[;(]|\\.\\s|\\.$|\\s*-\\s*(?:sbi|iob)|\\n|$)`;
const NAME = `([A-Za-z0-9*+][\\w&'.@*+/ -]{1,48}?)`;
const WHO_OUT = [
  new RegExp(`\\bUPI/(?:P2[AM]/)?\\d+/${NAME}(?=/|\\n|\\.\\s|$)`, 'i'),
  new RegExp(`;\\s*${NAME}\\s+credited`, 'i'),
  new RegExp(`\\btrf to\\s+${NAME}${STOP}`, 'i'),
  new RegExp(`\\bat\\s+(?!\\d{1,2}[:.])${NAME}${STOP}`, 'i'),
  new RegExp(`\\b(?:to|towards)\\s+(?!block|report|your|a/?c\\b|\\d{4,})${NAME}${STOP}`, 'i'),
  new RegExp(`\\bfor\\s+(?!rs|inr|₹|upi|your|dispute|\\d)${NAME}${STOP}`, 'i'),
];
const WHO_IN = [
  new RegExp(`\\b(?:NEFT|IMPS|RTGS)\\s*(?:Cr)?-[A-Z]{4}\\w*-${`([A-Za-z][\\w&. ]{1,48}?)`}(?=-|\\n|\\.|$)`, 'i'),
  new RegExp(`\\bfrom\\s+(?:VPA\\s+)?(?!your|a/?c\\b|hdfc bank|\\d{4,})${NAME}${STOP}`, 'i'),
  new RegExp(`\\bby\\s+(?!rs|inr|₹|\\d|a/?c)${NAME}${STOP}`, 'i'),
  new RegExp(`\\brefund\\b.*?\\bfrom\\s+${NAME}${STOP}`, 'i'),
];

const tidy = (s: string) => {
  const t = s.replace(/^[+*\s]+|[\s.,/-]+$/g, '').replace(/^VPA\s+/i, '').replace(/\s+/g, ' ');
  if (t.includes('@') || /\d{3,}/.test(t)) return t;
  return t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s&.-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : t;
};
const whoOf = (t: string, way: 'in' | 'out') => {
  for (const r of way === 'out' ? WHO_OUT : WHO_IN) {
    const m = t.match(r);
    if (m && !/^(?:a\/?c|acct|account|bank|card)\b/i.test(m[1])) return tidy(m[1]);
  }
  return null;
};

export function read(sms: Sms): Result {
  const t = sms.body.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
  const money = OUT.test(t) || IN.test(t);
  for (const [r, why] of SKIP) if (r.test(t)) return { kind: 'skip', sms, why };
  if (!money) return { kind: 'skip', sms, why: 'Not about a payment' };

  // A payment message names the account, the card or a UPI reference. Shops' own texts don't.
  const last4 =
    t.match(/(?:a\/?c|acct|account|card)(?:\s*(?:no\.?|number|ending(?:\s+(?:with|in))?))?[\s:.]*(?:[xX*.]+[\s-]*)?(\d{2,6})\b/i)?.[1]?.slice(-4) ??
    t.match(/\b[xX*]{1,}(\d{3,4})\b/)?.[1] ?? null;
  const ref = t.match(/(?:ref(?:\.|erence)?\s*(?:no\.?|number)?|upi(?:\s+ref)?|rrn|utr|refno)[\s:.#-]*(\d{9,16})/i)?.[1] ?? t.match(/UPI\/(?:P2[AM]\/)?(\d{9,16})/i)?.[1] ?? null;
  const amount = amountOf(t);
  if (amount === null) return last4 || ref ? { kind: 'unsure', sms, why: 'No amount found' } : { kind: 'skip', sms, why: 'Not about a payment' };
  if (!last4 && !ref) return { kind: 'skip', sms, why: 'No account or card named' };

  const o = t.search(OUT), i = t.search(IN);
  // "debited for Rs 240; UBER credited" is money going out: the first word decides
  const way: 'in' | 'out' = o >= 0 && (i < 0 || o < i) ? 'out' : 'in';
  const how: Payment['how'] =
    /\batm\b|withdrawn|cash wdl/i.test(t) ? 'ATM'
    : /e-?mandate|auto-?pay|\bnach\b|\bach\b|standing instruction|\bsip\b/i.test(t) ? 'Auto-pay'
    : /\bneft\b|\bimps\b|\brtgs\b/i.test(t) ? 'Bank transfer'
    : /\bupi\b|\bvpa\b|@/i.test(t) || (ref && /\bsent\b/i.test(t)) ? 'UPI'
    : /\bcard\b/i.test(t) ? 'Card'
    : 'Other';
  const bal = t.match(new RegExp(`(?:avl|avbl|avail(?:able)?|clr|closing|curr(?:ent)?)?\\.?\\s*bal(?:ance)?\\b[^\\d]{0,20}${AMT}`, 'i'));
  return {
    kind: 'payment', sms,
    payment: { id: sms.id, time: sms.time, amount, way, how, who: how === 'ATM' ? 'Cash withdrawal' : whoOf(t, way), last4, bank: bankOf(sms), ref, balance: bal ? num(bal[1]) : null },
  };
}

/** The same payment often comes twice: once from the bank, once from the UPI app */
export function merge(list: Payment[]): { payments: Payment[]; repeats: number } {
  const kept: Payment[] = [];
  let repeats = 0;
  for (const p of [...list].sort((a, b) => a.time - b.time)) {
    const twin = p.ref ? kept.find(k => k.ref === p.ref && k.way === p.way && k.amount === p.amount) : undefined;
    if (twin) { repeats++; twin.who ??= p.who; twin.balance ??= p.balance; } else kept.push({ ...p });
  }
  return { payments: kept.reverse(), repeats };
}

/** Hides every number that could identify someone, and keeps the shape of the message */
export const hideDetails = (body: string) =>
  body
    .replace(/[\w.-]+@[\w.-]+/g, 'name@bank')
    .replace(/https?:\/\/\S+|\b\w+\.\w{2,4}\/\S+/g, '[link]')
    .replace(/\d(?:[\d,]*\d)?/g, m => (m.replace(/,/g, '').length >= 3 ? m.replace(/\d/g, '1') : m));
