import { Scale } from "lucide-react";

const rows = [
  { label: "Rural Delivery Coverage", value: 98 },
  { label: "Urban Distribution", value: 94 },
  { label: "Tier-3 Cities Reach", value: 86 },
];

export function EthicsBar() {
  return (
    <div className="card-soft p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Equity Audit</h3>
        <Scale className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="text-xs text-muted-foreground mt-1">Fair distribution across regions</p>
      <div className="mt-4 space-y-3">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-foreground">{r.label}</span>
              <span className="font-semibold tabular-nums">{r.value}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${r.value}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
