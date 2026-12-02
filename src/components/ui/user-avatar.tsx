import React from "react";
import { cn } from "@/lib/utils";

/**
 * Renders a user's profile photo when `avatarUrl` is set,
 * or falls back to gradient initials.
 */
export function UserAvatar({
  name,
  avatarUrl,
  size = "md",
  className,
}: {
  name?: string | null;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = (name || "ST")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "ST";

  const sizeClass =
    size === "xs"
      ? "h-5 w-5 rounded-full text-[9px]"
      : size === "sm"
      ? "h-7 w-7 rounded-lg text-[10px]"
      : size === "lg"
      ? "h-16 w-16 rounded-2xl text-xl"
      : "h-9 w-9 rounded-xl text-xs";

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name || "Profile photo"}
        className={cn(
          "shrink-0 object-cover border border-blue-400/40 shadow-sm",
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center bg-gradient-to-br from-blue-600 to-violet-600 font-bold text-white shadow-sm",
        sizeClass,
        className
      )}
    >
      {initials}
    </div>
  );
}

