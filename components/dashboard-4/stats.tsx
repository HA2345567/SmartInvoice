import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Delta, DeltaIcon, DeltaValue } from "./delta";

export type Dashboard4Stat = {
  label: string;
  value: string;
  delta: number;
  hint: string;
};

export function DashboardStats({ stats }: { stats: Dashboard4Stat[] }) {
  return (
    <>
      {stats.map((s) => (
        <Card
          key={s.label}
          className="bg-[#1c1c1f] border-[#2e3338] rounded-xl shadow-none"
        >
          <CardHeader className="pb-2">
            <CardTitle className="font-normal text-[#939ea9] text-xs">
              {s.label}
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-2">
            <p className="text-balance font-semibold text-2xl text-white tabular-nums tracking-tight">
              {s.value}
            </p>
          </CardContent>
          <CardFooter className="gap-1.5 text-xs pt-0">
            <Delta value={s.delta} variant="default">
              <DeltaIcon />
              <DeltaValue />
            </Delta>
            <span className="text-pretty text-[#939ea9]">{s.hint}</span>
          </CardFooter>
        </Card>
      ))}
    </>
  );
}
