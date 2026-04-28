import { CheckCircle2, Route as RouteIcon, Truck } from "lucide-react";

export type RouteChoice = "astar" | "ai" | null;

export function RouteComparisonCard({
  selected,
  onSelect,
  isOptimizing,
  hasBlueRoute,
  hasOrangeRoute,
  onStartDispatch,
  isDispatching,
}: {
  selected: RouteChoice;
  onSelect: (choice: RouteChoice) => void;
  isOptimizing: boolean;
  hasBlueRoute: boolean;
  hasOrangeRoute: boolean;
  onStartDispatch: () => void;
  isDispatching: boolean;
}) {
  const canDispatch = !!selected && (selected === "astar" ? hasBlueRoute : hasOrangeRoute);

  return (
    <div className="card-soft p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <RouteIcon className="w-4 h-4 text-primary" />
            Route Comparison
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {isOptimizing ? "Generating AI route…" : "Pick a route and start dispatch"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3">
        <button
          type="button"
          onClick={() => onSelect("astar")}
          disabled={!hasBlueRoute || isDispatching}
          className={`text-left rounded-lg border p-3 transition disabled:opacity-60 disabled:cursor-not-allowed ${
            selected === "astar"
              ? "border-primary/40 bg-primary/5"
              : "border-border bg-card/70 hover:bg-muted/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-medium text-foreground">Fastest (Blue)</div>
            {selected === "astar" && <CheckCircle2 className="w-4 h-4 text-primary" />}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Shortest Path (1,900km) - High Risk (Bihar Floods)
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelect("ai")}
          disabled={!hasOrangeRoute || isDispatching}
          className={`text-left rounded-lg border p-3 transition disabled:opacity-60 disabled:cursor-not-allowed ${
            selected === "ai"
              ? "border-orange-500/40 bg-orange-500/5"
              : "border-border bg-card/70 hover:bg-muted/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-medium text-foreground">Climate-Safe (Orange)</div>
            {selected === "ai" && <CheckCircle2 className="w-4 h-4 text-orange-600" />}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            AI Optimized (2,150km) - Low Risk (Safe Passage)
          </div>
        </button>
      </div>

      <button
        type="button"
        onClick={onStartDispatch}
        disabled={!canDispatch || isDispatching}
        className="mt-4 w-full bg-primary hover:bg-action-hover disabled:opacity-60 disabled:cursor-not-allowed text-primary-foreground rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition shadow-sm"
      >
        <Truck className="w-4 h-4" />
        {isDispatching ? "Dispatch Running…" : "Start Dispatch"}
      </button>
    </div>
  );
}
