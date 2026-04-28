import { ShieldCheck, TrendingDown } from "lucide-react";

export function RiskCard({ monsoon }: { monsoon: boolean }) {
  const risk = monsoon ? 38 : 12;
  const level = risk < 20 ? "Low" : risk < 50 ? "Moderate" : "High";
  const tone =
    risk < 20
      ? { text: "text-success", bg: "bg-success-soft", bar: "bg-success" }
      : risk < 50
        ? { text: "text-warning", bg: "bg-warning/10", bar: "bg-warning" }
        : { text: "text-danger", bg: "bg-danger/10", bar: "bg-danger" };

  return (
    <div className="card-soft p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Risk Assessment</h3>
        <ShieldCheck className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-4xl font-bold text-foreground tabular-nums">{risk}%</span>
        <span className={`text-sm font-medium ${tone.text}`}>{level} Risk</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${tone.bar}`}
          style={{ width: `${risk}%` }}
        />
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <TrendingDown className="w-3.5 h-3.5 text-success" />
        <span>{monsoon ? "Elevated due to monsoon simulation" : "Down 4% vs last 24h"}</span>
      </div>
    </div>
  );
}
