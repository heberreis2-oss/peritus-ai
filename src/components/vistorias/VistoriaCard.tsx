import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface VistoriaCardProps {
  title: string;
  description: string;
  href: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export function VistoriaCard({
  title,
  description,
  href,
  icon,
  badge,
}: VistoriaCardProps) {
  return (
    <Link
      href={href}
      className="
        group
        rounded-xl
        border
        bg-white
        p-6
        shadow-sm
        transition-all
        hover:border-blue-500
        hover:shadow-md
      "
    >
      <div className="flex items-start justify-between">
        <div className="flex gap-4">
          {icon && (
            <div className="text-blue-600">
              {icon}
            </div>
          )}

          <div>
            <h3 className="font-semibold text-lg text-gray-900">
              {title}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {badge}

          <ChevronRight
            className="
              h-5
              w-5
              text-gray-400
              transition-transform
              group-hover:translate-x-1
            "
          />
        </div>
      </div>
    </Link>
  );
}