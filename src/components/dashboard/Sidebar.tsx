import { Map, BarChart3, ShieldCheck, Truck, Settings } from "lucide-react";
import { AnimatedLogo } from "@/components/AnimatedLogo";

export type ActiveTab = "map" | "shipments" | "analytics" | "safety" | "settings";

const items: Array<{ icon: typeof Map; label: string; tab: ActiveTab }> = [
  { icon: Map, label: "Map", tab: "map" },
  { icon: Truck, label: "Shipments", tab: "shipments" },
  { icon: BarChart3, label: "Analytics", tab: "analytics" },
  { icon: ShieldCheck, label: "Safety", tab: "safety" },
  { icon: Settings, label: "Settings", tab: "settings" },
];

export function Sidebar({
  activeTab,
  onChange,
}: {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}) {
  return (
    <aside className="card-soft w-16 flex flex-col items-center py-5 gap-1">
      <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center mb-3 overflow-hidden">
        <AnimatedLogo className="w-full h-full" />
      </div>
      <div className="h-px w-8 bg-border mb-2" />
      {items.map(({ icon: Icon, label, tab }) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            title={label}
            className={`group relative w-10 h-10 rounded-lg flex items-center justify-center transition ${
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="w-4.5 h-4.5" strokeWidth={1.75} />
            {isActive && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-primary" />
            )}
          </button>
        );
      })}
    </aside>
  );
}
