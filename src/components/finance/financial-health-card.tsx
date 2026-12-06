import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FinancialHealthResult } from "@/lib/calculations";

const FACTOR_LABEL: Record<keyof FinancialHealthResult["breakdown"], string> = {
  savingsRate: "Savings",
  investmentRate: "Investments",
  emergencyFund: "Emergency Fund",
  debt: "Debt",
  diversification: "Diversification",
};

function scoreColor(score: number): string {
  if (score >= 75) return "var(--positive)";
  if (score >= 50) return "var(--warning)";
  return "var(--negative)";
}

function scoreLabel(score: number): string {
  if (score >= 75) return "Healthy";
  if (score >= 50) return "Fair";
  return "Needs attention";
}

export function FinancialHealthCard({ result, insight }: { result: FinancialHealthResult; insight: string }) {
  const circumference = 2 * Math.PI * 42;
  const offset = circumference * (1 - result.score / 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Financial health</CardTitle>
        <CardDescription>Scored from your savings, investing, emergency fund, debt and diversification.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="flex shrink-0 flex-col items-center gap-2">
            <div className="relative size-32">
              <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="var(--muted)" strokeWidth="8" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={scoreColor(result.score)}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[34px] font-semibold leading-none tracking-[-1px] tabular-nums">{result.score}</span>
                <span className="mt-1 text-[11px] text-muted-foreground">/ 100</span>
              </div>
            </div>
            <span
              className="rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{ color: scoreColor(result.score), backgroundColor: `color-mix(in oklch, ${scoreColor(result.score)} 12%, transparent)` }}
            >
              {scoreLabel(result.score)}
            </span>
          </div>
          <div className="flex-1 space-y-3">
            {(Object.keys(result.breakdown) as (keyof typeof result.breakdown)[]).map((key) => (
              <div key={key} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{FACTOR_LABEL[key]}</span>
                  <span className="font-semibold tabular-nums">{result.breakdown[key]}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${result.breakdown[key]}%`, backgroundColor: scoreColor(result.breakdown[key]) }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="rounded-2xl bg-muted/70 px-4 py-3 text-sm text-muted-foreground">{insight}</p>
      </CardContent>
    </Card>
  );
}
