import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function StudyverseLogo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 group", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 shadow-lg shadow-blue-600/30 transition-transform duration-200 group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none">
          <path
            d="M4 6.5C4 5.39543 4.89543 4.5 6 4.5H11C11.5523 4.5 12 4.94772 12 5.5V18.5C12 19.0523 11.5523 19.5 11 19.5H6C4.89543 19.5 4 18.6046 4 17.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            d="M20 6.5C20 5.39543 19.1046 4.5 18 4.5H13C12.4477 4.5 12 4.94772 12 5.5V18.5C12 19.0523 12.4477 19.5 13 19.5H18C19.1046 19.5 20 18.6046 20 17.5V6.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="currentColor"
            fillOpacity="0.28"
          />
        </svg>
        <Sparkles className="absolute -right-1 -top-1 h-3.5 w-3.5 text-sky-300" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            AKTU<span className="gradient-text"> NOTES</span>
          </span>
          <span className="text-[10px] font-medium tracking-wider text-slate-500 dark:text-slate-400">
            BY AMAN SHARMA · B.TECH
          </span>
        </div>
      )}
    </Link>
  );
}
