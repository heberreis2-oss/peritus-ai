import type { ReactNode } from "react";

type DashboardCardProps = {
  title: string;
  value: string | number;
  description?: string;
  icon: ReactNode;
  accent?: "blue" | "green" | "amber" | "purple";
};

const accentStyles = {
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-purple-50 text-purple-600",
};

export default function DashboardCard({
  title,
  value,
  description,
  icon,
  accent = "blue",
}: DashboardCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          {description && (
            <p className="mt-1 text-xs text-slate-400">{description}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-lg ${accentStyles[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
