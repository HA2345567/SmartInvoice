import * as React from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type DeltaVariant = "default" | "badge";

interface DeltaContextValue {
  value: number;
  variant: DeltaVariant;
}

const DeltaContext = React.createContext<DeltaContextValue>({
  value: 0,
  variant: "default",
});

export function Delta({
  value,
  variant = "default",
  className,
  children,
}: {
  value: number;
  variant?: DeltaVariant;
  className?: string;
  children: React.ReactNode;
}) {
  const tone =
    value > 0
      ? variant === "badge"
        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
        : "text-emerald-400"
      : value < 0
        ? variant === "badge"
          ? "bg-red-500/15 text-red-400 border border-red-500/25"
          : "text-red-400"
        : variant === "badge"
          ? "bg-zinc-800 text-zinc-400 border border-zinc-700"
          : "text-zinc-400";

  return (
    <DeltaContext.Provider value={{ value, variant }}>
      <span
        className={cn(
          "inline-flex items-center gap-1 font-medium tabular-nums",
          variant === "badge" && "rounded-full px-2 py-0.5 text-[11px]",
          tone,
          className
        )}
      >
        {children}
      </span>
    </DeltaContext.Provider>
  );
}

export function DeltaIcon({ className }: { className?: string }) {
  const { value } = React.useContext(DeltaContext);
  if (value > 0) return <ArrowUpRight className={cn("w-3.5 h-3.5", className)} />;
  if (value < 0) return <ArrowDownRight className={cn("w-3.5 h-3.5", className)} />;
  return <ArrowRight className={cn("w-3.5 h-3.5", className)} />;
}

export function DeltaValue({ suffix = "%" }: { suffix?: string }) {
  const { value } = React.useContext(DeltaContext);
  const abs = Math.abs(value).toFixed(1).replace(/\.0$/, "");
  return (
    <span>
      {value > 0 ? "+" : value < 0 ? "-" : ""}
      {abs}
      {suffix}
    </span>
  );
}
