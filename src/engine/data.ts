// Loads the signed-in user's rows into the shape the screens use, and turns
// that shape back into rows. Saving compares the two and writes only what
// changed, so a screen can edit its data freely and just call save().
import type { SupabaseClient } from "@supabase/supabase-js";

/* eslint-disable @typescript-eslint/no-explicit-any -- the screens share one loosely typed state object */
export type State = Record<string, any>;
type Row = Record<string, any>;
type Rows = Record<string, Map<string, Row>>;

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const pad = (n: number) => String(n).padStart(2, "0");
const am = (iso: string) => +iso.slice(0, 4) * 12 + +iso.slice(5, 7) - 1;
export const thisMonth = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth(); };
const isoOf = (d: number, mo: number) => `${Math.floor(mo / 12)}-${pad((mo % 12) + 1)}-${pad(d)}`;
const clock = (iso?: string | null) => (iso ? new Date(iso) : new Date()).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const cents = (n: number) => Math.round((+n || 0) * 100) / 100;

const TYPE: Record<string, string> = { expense: "out", income: "in", transfer: "move", investment: "inv" };
const TYPE_BACK: Record<string, string> = { out: "expense", in: "income", move: "transfer", inv: "investment" };
/** Older rows store lucide icon names */
const CAT_ICON: Record<string, [string, string]> = {
  Home: ["house-line", "home"], UtensilsCrossed: ["fork-knife", "food"], Car: ["car", "transport"], ShoppingBag: ["shopping-bag", "shopping"],
  ShoppingCart: ["shopping-bag", "shopping"], Clapperboard: ["film-strip", "fun"], Plane: ["airplane-tilt", "transport"], Receipt: ["lightning", "bills"],
  HeartPulse: ["heartbeat", "health"], MoreHorizontal: ["dots-three-circle", "other"], Wallet: ["wallet", "home"], Gift: ["gift", "health"],
  Briefcase: ["laptop", "home"], ShieldCheck: ["shield-check", "bills"], Target: ["target", "other"], TrendingUp: ["trend-up", "fun"], ArrowLeftRight: ["repeat", "other"],
};
const CLASS: Record<string, [string, string]> = {
  mutual_fund: ["Mutual fund", "fun"], equity: ["Stocks", "bills"], etf: ["Stocks", "bills"], crypto: ["Crypto", "shopping"], gold: ["Gold", "food"],
  epf: ["Retirement", "transport"], ppf: ["Retirement", "transport"], fd: ["Fixed deposit", "home"], bonds: ["Bonds", "health"],
};
const LOAN: Record<string, string> = { personal_loan: "Personal", vehicle_loan: "Vehicle", home_loan: "Home", education_loan: "Study", other: "Other", credit_card: "Other" };
const LOAN_BACK: Record<string, string> = { Personal: "personal_loan", Vehicle: "vehicle_loan", Home: "home_loan", Study: "education_loan", Other: "other" };

/** Months until a loan ends, as "March 2028" */
export const loanEnd = (left: number, rate: number, emi: number) => {
  const r = rate / 1200, n = r ? -Math.log(1 - (left * r) / emi) / Math.log(1 + r) : left / emi;
  if (!emi || !isFinite(n) || n < 0) return "";
  const m = thisMonth() + Math.ceil(n - 1e-9);
  return `${MONTHS[m % 12]} ${Math.floor(m / 12)}`;
};

export const DEFAULT_SET = {
  tint: "green", icon: "duo",
  logo: true, ask: true, large: true, budgetA: true, billsA: true, price: true, lock: true, after: "1 minute",
  startHide: false, paise: false, indian: true, monday: true,
};
/** Everything that is kept in app_state rather than in a table of its own */
const EXTRA = ["theme", "hide", "seen", "budget", "salary", "payday", "pending", "bills", "subs", "friends", "rules", "slim", "bset", "logos", "brand", "set", "photo", "main", "noted", "order", "pays", "payFrom", "payNo", "payAcct", "budNext", "began", "places"];

export const blank = (): State => ({
  auth: false, theme: "auto", hide: false, pin: false, name: "", email: "", photo: "", seen: {}, budget: 0, salary: 0, payday: 1, limits: {}, pending: [], tx: [], old: [],
  accts: {}, cards: [], loans: [], hold: [], props: [], bills: [], subs: [], goals: [], friends: [], cats: [], logos: {}, brand: {}, slim: {}, bset: {}, rules: {}, noted: {},
  fire: { age: 30, target: 50, spend: 0, sip: 0, ret: 11, inf: 6, wd: 3.5 }, set: { ...DEFAULT_SET }, main: "", gone: {}, order: [], raw: { cats: [], budgets: {}, fx: 83 },
});

async function all(db: SupabaseClient, table: string, order: string): Promise<Row[]> {
  // The API returns at most 1,000 rows at a time
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select("*").order(order, { ascending: false }).order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
const one = async (db: SupabaseClient, table: string): Promise<Row | null> => {
  const { data, error } = await db.from(table).select("*").maybeSingle();
  if (error) throw new Error(error.message);
  return data;
};

/** Next due dates move forward on their own once their month has passed */
const roll = (b: Row, now: number) => {
  const step = ({ "Every month": 1, "Every 3 months": 3, "Every year": 12 } as Record<string, number>)[b.rep || "Every month"] || 0;
  let mo = am(b.due);
  if (mo < now && step) { while (mo < now) mo += step; b.paid = 0; b.skip = false; b.skipm = null; delete b.tx; }
  // Set for a number of months, and the last one has gone by
  if (b.until && mo > b.until) return null;
  b.d = Math.min(+b.due.slice(8, 10), 31);
  b.m = mo - now <= 0 ? 12 : mo - now;
  return mo < now ? null : b;
};
const unroll = (b: Row, now: number) => {
  const { d, m, ...rest } = b, mo = now + (m === 12 ? 0 : m), last = new Date(Math.floor(mo / 12), (mo % 12) + 1, 0).getDate();
  // Keep the 31st as the 31st, even in a shorter month
  return { ...rest, due: `${isoOf(Math.min(d, last), mo).slice(0, 8)}${pad(d)}` };
};

export async function load(db: SupabaseClient, user: { id: string; email?: string; user_metadata?: Row }, fx: number): Promise<{ S: State; cloud: boolean }> {
  const [accounts, txs, cats, budgets, goals, invs, invTx, liabs, assets, fire, profile, extra] = await Promise.all([
    all(db, "accounts", "created_at"), all(db, "transactions", "date"), all(db, "categories", "name"), all(db, "budgets", "created_at"), all(db, "goals", "created_at"),
    all(db, "investments", "created_at"), all(db, "investment_transactions", "date"), all(db, "liabilities", "created_at"), all(db, "other_assets", "created_at"),
    one(db, "fire_profiles"), one(db, "profiles"), db.from("app_state").select("data").maybeSingle(),
  ]);
  // The table is new: until it exists, those extras are kept in this browser
  const cloud = !extra.error;
  if (extra.error && !/app_state|does not exist|schema cache/i.test(extra.error.message)) throw new Error(extra.error.message);
  let x: Row = extra.data?.data ?? {};
  if (!Object.keys(x).length) { try { x = JSON.parse(localStorage.getItem(`wl-extra:${user.id}`) || "{}"); } catch {} }

  const S = blank(), now = thisMonth(), X = x.x ?? {};
  for (const k of EXTRA) if (x[k] !== undefined) S[k] = x[k];
  S.set = { ...DEFAULT_SET, ...x.set };
  Object.assign(S, { auth: true, email: user.email ?? "", name: profile?.name || user.user_metadata?.name || (user.email ?? "").split("@")[0], salary: +(x.salary ?? profile?.monthly_income ?? 0), gone: x.gone ?? {} });
  S.raw = { fx, budgets: {}, profile, fire, cats: cats.map((c) => ({ id: c.id, name: c.name, kind: c.kind, own: !!c.user_id, icon: c.icon, color: c.color })) };

  // Categories: shared ones can't be edited in the database, so changes to them are kept as overrides
  const cx = X.cat ?? {}, nameOf: Record<string, string> = {};
  for (const c of cats) nameOf[c.id] = cx[c.id]?.n ?? c.name;
  S.cats = cats.filter((c) => c.kind === "expense" && !cx[c.id]?.hide).map((c) => {
    const [ic, col] = CAT_ICON[c.icon] ?? [c.icon, String(c.color).replace(/^chart-\d+$/, "other")];
    return { id: c.id, n: nameOf[c.id], ic: cx[c.id]?.ic ?? ic, c: cx[c.id]?.c ?? col, count: cx[c.id]?.count ?? true };
  });
  const seat = (id: string) => { const i = S.order.indexOf(id); return i < 0 ? 999 : i; };
  S.cats.sort((a: Row, b: Row) => seat(a.id) - seat(b.id) || +(a.n === "Other") - +(b.n === "Other") || a.n.localeCompare(b.n));
  if (!S.cats.length) S.cats = [{ id: crypto.randomUUID(), n: "Other", ic: "dots-three-circle", c: "other", count: true }];

  // Accounts. The first cash account is always known as "cash".
  const key: Record<string, string> = {}, ax = X.acct ?? {}, holders = new Set(invs.map((i) => i.account_id));
  for (const a of [...accounts].reverse()) {
    if (S.gone[a.id]) continue;
    const e = ax[a.id] ?? {}, bank = a.institution === "—" ? "" : a.institution;
    if (a.account_group === "credit") {
      S.cards.push({ id: a.id, n: a.name, bank, l: a.last4 ?? "", b: a.balance, lim: 0, day: 15, min: 0, un: 0, ...e });
    } else if (a.account_group === "cash" || a.account_group === "bank") {
      const cash = a.account_group === "cash", k = cash && !S.accts.cash ? "cash" : a.id;
      key[a.id] = k;
      S.accts[k] = { id: a.id, n: a.name, l: a.last4 ?? "", b: a.balance, bank: cash ? "" : bank, type: cash ? (/paytm|amazon/i.test(a.name) ? a.name : "Cash") : a.type === "current" ? "Current" : "Savings", up: cash ? "Cash" : bank, ...e, grp: a.account_group };
    } else if (!holders.has(a.id)) {
      // An investment account with a balance and no holdings of its own
      S.hold.push({ id: a.id, ac: 1, n: a.name, s: CLASS[a.type]?.[0] ?? "Other", c: CLASS[a.type]?.[1] ?? "other", v: a.balance, i: a.balance, ...(X.hold?.[a.id] ?? {}) });
    }
  }
  const k = (id: string | null) => (id ? key[id] ?? id : "");
  for (const l of [...liabs].reverse()) {
    if (S.gone[l.id]) continue;
    if (l.type === "credit_card") {
      if (l.account_id && S.cards.some((c: Row) => c.id === l.account_id)) continue;
      S.cards.push({ id: l.id, liab: 1, n: l.name, bank: l.name.replace(/ (credit )?card.*/i, ""), l: "", b: l.outstanding_amount, lim: l.principal, day: 15, min: l.monthly_payment, un: 0, ...(ax[l.id] ?? {}) });
      continue;
    }
    S.loans.push({ id: l.id, n: l.name, s: "", type: LOAN[l.type], left: l.outstanding_amount, of: Math.max(l.principal, l.outstanding_amount), rate: l.interest_rate, emi: l.monthly_payment, day: 5, paid: [], acct: k(l.account_id), ...(X.loan?.[l.id] ?? {}), end: loanEnd(l.outstanding_amount, l.interest_rate, l.monthly_payment) });
  }
  for (const i of [...invs].reverse()) {
    const f = i.currency === "USD" ? fx : 1, [s, c] = CLASS[i.asset_class] ?? CLASS.bonds, unit = !["fd", "epf", "ppf", "bonds"].includes(i.asset_class);
    const v = Math.round(i.quantity * i.current_price * f), put = Math.round(i.quantity * i.average_cost * f);
    S.hold.push({ id: i.id, n: i.asset_name, s, c, cls: i.asset_class, cur: i.currency, v, i: put, units: unit ? i.quantity : 0, acct: k(i.account_id), raw: { v, i: put, q: i.quantity, a: i.average_cost, p: i.current_price }, ...(X.hold?.[i.id] ?? {}),
      log: invTx.filter((t) => t.investment_id === i.id).map((t) => [({ buy: "Bought", sell: "Sold", dividend: "Dividend" } as Row)[t.type], t.date, Math.round(t.amount * f), t]) });
  }
  S.props = [...assets].reverse().map((p) => ({ id: p.id, n: p.name, v: p.value, type: ({ property: "Home", vehicle: "Vehicle", other: "Other" } as Row)[p.category], ch: 0, nw: true, ...(X.prop?.[p.id] ?? {}) }));
  S.goals = [...goals].reverse().map((g) => ({ id: g.id, n: g.name, ic: CAT_ICON[g.icon]?.[0] ?? g.icon ?? "target", have: g.current_amount, want: g.target_amount, mo: g.monthly_contribution, by: String(g.target_date).slice(0, 7), log: [], start: "", ...(X.goal?.[g.id] ?? {}) }));
  for (const b of budgets) { const n = nameOf[b.category_id]; if (n) { S.limits[n] = b.amount; S.raw.budgets[b.category_id] = b.id; } }
  if (fire) S.fire = { age: fire.current_age, target: fire.target_retirement_age, spend: Math.round(fire.annual_expenses / 12), sip: fire.monthly_investment, ret: fire.expected_return, inf: fire.inflation, wd: fire.withdrawal_rate };

  const tx = X.tx ?? {};
  for (const t of txs) {
    const mo = am(t.date), r: Row = {
      id: t.id, d: +t.date.slice(8, 10), time: clock(t.created_at), name: t.merchant, cid: t.category_id ?? "", type: TYPE[t.type], amt: t.amount, acct: k(t.account_id), manual: 1,
      cat: nameOf[t.category_id] ?? (t.type === "income" ? "Income" : t.type === "transfer" ? "Transfer" : t.type === "investment" ? "Investment" : "Other"),
      ...(t.to_account_id ? { to: k(t.to_account_id) } : {}), ...(t.liability_id ? { [S.cards.some((c: Row) => c.id === t.liability_id) ? "to" : "loan"]: t.liability_id } : {}), ...(t.investment_id ? { inv: t.investment_id } : {}),
      ...(t.notes ? { note: t.notes } : {}), ...(t.tags?.length ? { tag: t.tags[0], tags: t.tags } : {}), ...(tx[t.id] ?? {}), at: t.created_at, day0: t.date,
    };
    r.t0 = r.time;
    if (mo === now) S.tx.push(r); else { r.mo = mo; S.old.push(r); }
  }
  const newest = (a: Row, b: Row) => ((b.mo ?? now) - (a.mo ?? now)) || b.d - a.d || String(b.at).localeCompare(String(a.at));
  S.tx.sort(newest); S.old.sort(newest);
  S.bills = (S.bills as Row[]).map((b) => roll(b, now)).filter(Boolean);
  return { S, cloud };
}

const pick = (o: Row, keys: string[]) => { const r: Row = {}; for (const k of keys) if (o[k] !== undefined && o[k] !== "") r[k] = o[k]; return r; };

/** The rows this state stands for. Two states with the same rows need no write. */
export function rows(S: State, uid: string): Rows {
  const now = thisMonth(), out: Rows = {}, put = (t: string, r: Row) => (out[t] ??= new Map()).set(r.id, r);
  for (const t of ["accounts", "categories", "liabilities", "investments", "other_assets", "goals", "budgets", "transactions", "investment_transactions", "profiles", "fire_profiles", "app_state"]) out[t] = new Map();
  const id = (k?: string) => (k ? S.accts[k]?.id ?? k : null), X: Row = { acct: {}, loan: {}, hold: {}, prop: {}, goal: {}, tx: {}, cat: {} };
  const cid = new Map<string, string>();
  for (const c of S.cats) {
    cid.set(c.n, c.id);
    const o = S.raw.cats.find((r: Row) => r.id === c.id);
    if (o && !o.own) { const [ic, col] = CAT_ICON[o.icon] ?? [o.icon, "other"]; if (c.n !== o.name || c.ic !== ic || c.c !== col || c.count === false) X.cat[c.id] = { n: c.n, ic: c.ic, c: c.c, count: c.count }; }
    else { put("categories", { id: c.id, name: c.n, kind: "expense", icon: o && CAT_ICON[o.icon]?.[0] === c.ic ? o.icon : c.ic, color: o && CAT_ICON[o.icon] ? o.color : c.c }); if (c.count === false) X.cat[c.id] = { n: c.n, count: false }; }
  }
  for (const o of S.raw.cats) if (o.kind === "expense" && !o.own && !S.cats.some((c: Row) => c.id === o.id)) X.cat[o.id] = { hide: 1 };
  const kindId = (kind: string, name: string) => (S.raw.cats.find((c: Row) => c.kind === kind && c.name === name) ?? S.raw.cats.find((c: Row) => c.kind === kind))?.id ?? null;

  for (const a of Object.values(S.accts) as Row[]) {
    const cash = a.grp ? a.grp === "cash" : !a.l && !a.bank;
    put("accounts", { id: a.id, name: a.n, account_group: cash ? "cash" : "bank", type: cash ? "cash_wallet" : a.type === "Current" ? "current" : "savings", institution: a.bank || "—", balance: cents(a.b), last4: a.l || null, is_liability_account: false });
    X.acct[a.id] = pick(a, ["nw", "track", "type", "src"]);
  }
  for (const c of S.cards) {
    if (c.liab) put("liabilities", { id: c.id, account_id: null, name: c.n, type: "credit_card", principal: cents(c.lim || c.b), outstanding_amount: cents(c.b), interest_rate: c.rate ?? 0, monthly_payment: cents(c.min) });
    else put("accounts", { id: c.id, name: c.n, account_group: "credit", type: "credit_card", institution: c.bank || "—", balance: cents(c.b), last4: c.l || null, is_liability_account: true });
    X.acct[c.id] = pick(c, ["lim", "day", "min", "un", "rate", "plan", ...(c.liab ? ["l", "bank"] : [])]);
  }
  for (const l of S.loans) {
    put("liabilities", { id: l.id, account_id: id(l.acct), name: l.n, type: LOAN_BACK[l.type] ?? "other", principal: cents(l.of), outstanding_amount: cents(l.left), interest_rate: l.rate || 0, monthly_payment: cents(l.emi) });
    X.loan[l.id] = pick(l, ["s", "day", "paid", "start", "ten", "how", "base", "asof", "iday", "added", "grew", "ae", "plan", "began", "pay", "due"]);
  }
  for (const h of S.hold) {
    X.hold[h.id] = pick(h, ["sip", "rate", "mat", "s", "c"]);
    if (h.ac) { const o = CLASS_ROW[h.s] ?? "mutual_fund"; put("accounts", { id: h.id, name: h.n, account_group: "investment", type: o, institution: h.n, balance: cents(h.v), last4: null, is_liability_account: false }); continue; }
    const f = h.cur === "USD" ? S.raw.fx : 1, q = h.units || h.raw?.q || 1, same = h.raw && h.raw.v === h.v && h.raw.i === h.i && h.raw.q === q;
    put("investments", { id: h.id, account_id: id(h.acct), asset_name: h.n, asset_class: h.cls, currency: h.cur ?? "INR", quantity: q, average_cost: same ? h.raw.a : h.i / q / f, current_price: same ? h.raw.p : h.v / q / f });
    for (const l of h.log ?? []) if (l[3]) { const t = l[3]; put("investment_transactions", { id: t.id, investment_id: h.id, type: t.type, quantity: t.quantity, price: t.price, amount: t.amount, date: t.date, linked_transaction_id: t.linked_transaction_id ?? null }); }
  }
  for (const p of S.props) { put("other_assets", { id: p.id, name: p.n, category: p.type === "Vehicle" ? "vehicle" : p.type === "Home" || p.type === "Land" ? "property" : "other", value: cents(p.v) }); X.prop[p.id] = pick(p, ["type", "ch", "nw"]); }
  for (const g of S.goals) { put("goals", { id: g.id, name: g.n, icon: g.ic, target_amount: cents(g.want), current_amount: cents(g.have), target_date: `${g.by}-01`, monthly_contribution: cents(g.mo) }); X.goal[g.id] = pick(g, ["start", "fin", "log"]); }
  for (const [n, v] of Object.entries(S.limits)) { const c = cid.get(n); if (c && v) put("budgets", { id: (S.raw.budgets[c] ??= crypto.randomUUID()), category_id: c, amount: v }); }
  // Older cards are kept as debts rather than accounts, so payments to them link there
  const owed = new Set(S.cards.filter((c: Row) => c.liab).map((c: Row) => c.id));
  for (const t of [...S.tx, ...S.old] as Row[]) {
    const date = isoOf(t.d, t.mo ?? now), type = TYPE_BACK[t.type];
    if (!t.at || t.day0 !== date || t.t0 !== t.time) {
      const q = String(t.time).match(/(\d+):(\d+) (\w+)/), h = q ? (+q[1] % 12) + (q[3] === "PM" ? 12 : 0) : 12;
      t.at = new Date(Math.floor((t.mo ?? now) / 12), (t.mo ?? now) % 12, t.d, h, q ? +q[2] : 0).toISOString(); t.day0 = date; t.t0 = t.time;
    }
    put("transactions", { id: t.id, account_id: id(t.acct), to_account_id: owed.has(t.to) ? null : id(t.to), liability_id: t.loan ?? (owed.has(t.to) ? t.to : null), investment_id: t.inv ?? null, type, amount: cents(t.amt), category_id: cid.get(t.cat) ?? (t.cid && S.raw.cats.some((c: Row) => c.id === t.cid && c.name === t.cat) ? t.cid : type === "expense" ? null : kindId(type, t.cat)), merchant: t.name, date, notes: t.note || null, tags: t.tag ? [t.tag, ...(t.tags ?? []).filter((g: string) => g !== t.tag && g !== t.tags[0])] : null, created_at: t.at });
    const e = pick(t, ["mine", "person", "via", "pr"]);
    // The database has one income category; "From a friend" or "Refund" is kept beside it
    if (type === "income" && t.cat && !S.raw.cats.some((c: Row) => c.kind === "income" && c.name === t.cat)) e.cat = t.cat; if (Object.keys(e).length) X.tx[t.id] = e;
  }
  put("profiles", { id: "me", user_id: uid, name: S.name });
  const F = S.fire; put("fire_profiles", { id: "me", user_id: uid, current_age: Math.round(F.age), target_retirement_age: Math.round(F.target), annual_expenses: F.spend * 12, monthly_investment: F.sip, expected_return: F.ret, inflation: F.inf, withdrawal_rate: F.wd });
  const x: Row = { x: X, gone: S.gone };
  for (const k of EXTRA) x[k] = S[k];
  x.order = S.cats.map((c: Row) => c.id);
  x.bills = S.bills.map((b: Row) => unroll(b, now));
  put("app_state", { id: "me", user_id: uid, data: JSON.parse(JSON.stringify(x)) });
  return out;
}
const CLASS_ROW: Record<string, string> = { "Mutual fund": "mutual_fund", Stocks: "etf", Gold: "gold", Retirement: "epf", "Fixed deposit": "fd", Crypto: "crypto" };

/** Parents before children, so links always point at rows that exist */
const ORDER = ["profiles", "categories", "accounts", "liabilities", "investments", "other_assets", "goals", "budgets", "transactions", "investment_transactions", "fire_profiles", "app_state"];
/** Removing these for good would take their payments with them, so they are only hidden */
const HIDE = new Set(["accounts"]);

export type Op = { t: string; up?: Row[]; del?: string[] };
export const snapshot = (S: State, uid: string) => { const r = rows(S, uid), o: Record<string, Map<string, string>> = {}; for (const t in r) o[t] = new Map([...r[t]].map(([k, v]) => [k, JSON.stringify(v)])); return { r, o }; };

export function diff(before: Record<string, Map<string, string>>, S: State, uid: string) {
  for (const k of before.accounts.keys()) {
    const here = Object.values(S.accts).some((a) => (a as Row).id === k) || S.cards.some((c: Row) => c.id === k) || S.hold.some((h: Row) => h.id === k);
    if (here) delete S.gone[k]; else S.gone[k] = 1;
  }
  const { r, o } = snapshot(S, uid), up: Op[] = [], del: Op[] = [];
  for (const t of ORDER) {
    const u = [...o[t]].filter(([k, v]) => before[t].get(k) !== v).map(([k]) => r[t].get(k)!), d = HIDE.has(t) ? [] : [...before[t].keys()].filter((k) => !o[t].has(k));
    if (u.length) up.push({ t, up: u });
    if (d.length) del.unshift({ t, del: d });
  }
  // Hidden accounts stay in the picture so they are not hidden twice
  for (const [k, v] of before.accounts) if (!o.accounts.has(k)) o.accounts.set(k, v);
  return { ops: [...up, ...del], after: o };
}

export async function run(db: SupabaseClient, ops: Op[], uid: string, cloud: boolean) {
  for (const { t, up, del } of ops) {
    if (del) { for (let i = 0; i < del.length; i += 100) { const { error } = await db.from(t).delete().in("id", del.slice(i, i + 100)); if (error) throw new Error(error.message); } continue; }
    if (t === "app_state") {
      if (!cloud) { try { localStorage.setItem(`wl-extra:${uid}`, JSON.stringify(up![0].data)); } catch {} continue; }
      const { error } = await db.from(t).upsert({ user_id: uid, data: up![0].data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (error) throw new Error(error.message);
      continue;
    }
    const mine = t === "profiles" || t === "fire_profiles";
    const list = up!.map((r) => { const { id, ...rest } = r; return mine ? rest : { id, user_id: uid, ...rest }; });
    for (let i = 0; i < list.length; i += 200) {
      const { error } = await db.from(t).upsert(list.slice(i, i + 200), { onConflict: mine ? "user_id" : "id" });
      if (error) throw new Error(error.message);
    }
  }
}
