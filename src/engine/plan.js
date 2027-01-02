// Payday and loan sums. Dates are "2026-12-31" text; months are counted from year 0.
const pad = (n) => String(n).padStart(2, "0");
export const dim = (a) => new Date(Math.floor(a / 12), (a % 12) + 1, 0).getDate();
const at = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const amOf = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
const mk = (a, d) => `${Math.floor(a / 12)}-${pad((a % 12) + 1)}-${pad(Math.min(d, dim(a)))}`;
const gap = (a, b) => Math.round((at(b) - at(a)) / 864e5);

/** The day of month a salary lands: a fixed date, or the first or last weekday */
export const payDay = (rule, a) => {
  const n = dim(a), off = (d) => [0, 6].includes(new Date(Math.floor(a / 12), a % 12, d).getDay());
  if (rule === "last") { let d = n; while (off(d)) d--; return d; }
  if (rule === "first") { let d = 1; while (off(d)) d++; return d; }
  return Math.min(+rule || 1, n);
};

/** Months between two dates, counting part months */
export const monthsTo = (from, to) => {
  if (to <= from) return 0;
  let n = amOf(to) - amOf(from);
  const day = +from.slice(8, 10);
  if (mk(amOf(from) + n, day) > to) n--;
  return n + gap(mk(amOf(from) + n, day), to) / 30.4375;
};

/** The payment that clears `left` in `n` months */
export const emiFor = (left, rate, n) => {
  const r = rate / 1200;
  return n > 0 ? Math.ceil(r ? (left * r) / (1 - (1 + r) ** -n) : left / n) : 0;
};

/** One month's interest. Simple interest is charged on the loan amount alone, which falls once a payment goes past the interest. */
const grow = (l, left, before, part = 1) => {
  if (before && l.how === "simple") l.base = Math.min(l.base ?? left, left);
  return ((before && l.how === "simple" ? l.base : left) * (l.rate || 0) / 1200) * part;
};

/** Adds each month's interest that has fallen due since the loan was last brought up to date */
export function accrue(l, today) {
  let n = 0;
  if (!l.asof) return n;
  if (!(l.left > 0) || !l.rate) { l.asof = today; return n; }
  l.iday ??= +l.asof.slice(8, 10);
  for (let i = 0; i < 600; i++) {
    const before = !!l.start && l.asof < l.start;
    let next = mk(amOf(l.asof) + 1, l.iday), part = 1;
    if (before && next > l.start) { next = l.start; part = gap(l.asof, next) / 30.4375; }
    if (next > today) break;
    const add = Math.round(grow(l, l.left, before || !!l.pay, part) * 100) / 100;
    l.left = Math.round((l.left + add) * 100) / 100;
    l.of = Math.max(l.of || 0, l.left);
    l.added = Math.round(((l.added || 0) + add) * 100) / 100;
    l.grew = [[next, add], ...(l.grew ?? [])].slice(0, 60);
    l.asof = next; n++;
    if (before && next === l.start) { l.iday = +l.start.slice(8, 10); if (l.ae && l.ten) l.emi = emiFor(l.left, l.rate, l.ten); }
  }
  return n;
}

/** Month-by-month run of a loan. `pay` is what you pay each month, never less than the EMI once EMIs run. `skip` is how many months pass before `pay` begins. */
export function run(l, today, { pay = 0, now = false, lump = 0, emi = l.emi || 0, skip = 0, cur = false } = {}) {
  l = { ...l };
  let left = Math.max(0, l.left - lump), int = 0, paid = Math.min(lump, l.left), n = 0, k = 0;
  const path = [left];
  // `cur`: this month's payment is still to come, or counted as if it were
  if (cur) { const p = Math.min(Math.max(pay, l.start && l.start > today ? 0 : emi), left); left -= p; paid += p; }
  // The first EMI covers the month before it, so interest builds up until a month before the start
  let pre = l.start ? Math.max(0, monthsTo(today, l.start) - 1) : 0;
  while (pre > 0.02 && left > 0.5) {
    const part = Math.min(1, pre), i = grow(l, left, true, part);
    left += i; int += i; pre -= part; n += part;
    if (now && part === 1) { const p = k++ < skip ? 0 : Math.min(pay, left); left -= p; paid += p; }
    path.push(left);
  }
  const start = left, each = Math.max(pay, emi);
  if (left > 0.5 && each <= (left * (l.rate || 0)) / 1200) return { never: true, start, int, need: Math.ceil((left * l.rate) / 1200) };
  for (let i = 0; i < 1200 && left > 0.5; i++) {
    const x = (left * (l.rate || 0)) / 1200, p = Math.min(k++ < skip ? emi : each, left + x);
    left += x - p; int += x; paid += p; n++;
    path.push(Math.max(0, left));
  }
  if (left > 0.5) return { never: true, start, int, need: Math.ceil((left * l.rate) / 1200) };
  return { n: Math.ceil(n - 1e-6), int, paid, start, path, end: amOf(today) + Math.ceil(n - 1e-6) };
}

/** What is owed when EMIs begin, and the EMI that clears it in the time given */
export const owedAtStart = (l, today) => run({ ...l, emi: 1e12 }, today).start;
export const schedule = (l, today) => {
  const start = owedAtStart(l, today), fit = l.ten ? emiFor(start, l.rate || 0, l.ten) : 0;
  return { start, emi: l.ae ? fit : Math.max(l.emi || 0, (l.emi || 0) <= (start * (l.rate || 0)) / 1200 ? fit : 0) };
};
export const span = (n) => {
  const y = Math.floor(n / 12), m = n % 12, p = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;
  return [y ? p(y, "year") : "", m || !y ? p(m, "month") : ""].filter(Boolean).join(" ");
};
