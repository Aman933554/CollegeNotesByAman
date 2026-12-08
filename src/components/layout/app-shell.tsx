"use client";

import React, { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Bookmark,
  BookOpen,
  Download,
  FileQuestion,
  Gift,
  Home,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UploadCloud,
  User,
  X,
} from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useTheme } from "@/components/providers/theme-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { cn } from "@/lib/utils";
import { GlobalSearchModal } from "@/components/search/global-search-modal";
import { useQuery } from "@tanstack/react-query";
import type { NotificationItem } from "@/types/database";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const STUDENT_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Notes Library", href: "/notes", icon: BookOpen },
  { label: "PYQ Papers", href: "/pyqs", icon: FileQuestion },
  { label: "AKTU Quantum", href: "/quantum", icon: Sparkles },
  { label: "Syllabus", href: "/syllabus", icon: ListChecks },
  { label: "Referrals", href: "/referrals", icon: Gift },
  { label: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  { label: "Downloads", href: "/downloads", icon: Download },
];

const MOBILE_BOTTOM_NAV: NavItem[] = [
  { label: "Home", href: "/", icon: Home },
  { label: "Notes", href: "/notes", icon: BookOpen },
  { label: "PYQs", href: "/pyqs", icon: FileQuestion },
  { label: "Quantum", href: "/quantum", icon: Sparkles },
  { label: "Profile", href: "/profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { profile, authenticated, signOut } = useAuthProfile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<Event & { prompt?: () => Promise<void> } | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (pathname === href) return;
    e.preventDefault();
    setPendingHref(href);
    requestAnimationFrame(() => {
      startTransition(() => {
        router.push(href);
      });
    });
  };

  const { data: notifData } = useQuery<{
    notifications: NotificationItem[];
    unreadCount: number;
  }>({
    queryKey: ["notifications-header"],
    queryFn: async () => {
      const res = await fetch("/api/notifications");
      if (!res.ok) return { notifications: [], unreadCount: 0 };
      return res.json();
    },
    enabled: authenticated,
    refetchInterval: 60000,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as Event & { prompt?: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (installPrompt?.prompt) {
      await installPrompt.prompt();
      setInstallPrompt(null);
    }
  };

  const unreadCount = notifData?.unreadCount ?? 0;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-[var(--bg-secondary)]/90 backdrop-blur-xl dark:border-slate-800/80 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-200/70 px-5 dark:border-slate-800/70">
          <StudyverseLogo href="/" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Learning Hub
          </p>
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            const currentPath = pendingHref || pathname;
            const active =
              item.href === "/"
                ? currentPath === "/"
                : currentPath === item.href || currentPath.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className={cn(
                  "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-gradient-to-r from-blue-600/15 to-violet-600/15 text-blue-600 ring-1 ring-blue-500/30 dark:text-blue-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4 transition-colors",
                      active ? "text-blue-500" : "text-slate-400 group-hover:text-blue-500"
                    )}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          {(profile?.role === "contributor" || profile?.role === "admin") && (
            <>
              <p className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Creator & Governance
              </p>
              <Link
                href="/contributor"
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  pathname.startsWith("/contributor")
                    ? "bg-blue-600/15 text-blue-500 ring-1 ring-blue-500/30"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60"
                )}
              >
                <UploadCloud className="h-4 w-4" />
                Contributor Studio
              </Link>
            </>
          )}

          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                pathname.startsWith("/admin")
                  ? "bg-violet-600/15 text-violet-400 ring-1 ring-violet-500/30"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="border-t border-slate-200/70 p-3 dark:border-slate-800/70">
          {installPrompt && (
            <button
              onClick={handleInstallPwa}
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600/15 px-3 py-2 text-xs font-semibold text-blue-500 hover:bg-blue-600/25"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Install STUDYVERSE App
            </button>
          )}

          {authenticated && profile ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-100/80 p-2.5 dark:bg-slate-900/70">
              <Link href="/profile" className="shrink-0">
                <UserAvatar name={profile.full_name} avatarUrl={profile.avatar_url} size="md" />
              </Link>
              <Link href="/profile" className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {profile.full_name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {profile.branch?.code || "B.Tech"} · {profile.role}
                </p>
              </Link>
              <button
                onClick={signOut}
                title="Logout"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                className="rounded-xl border border-slate-300 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-2 text-center text-xs font-semibold text-white"
              >
                Sign Up
              </Link>
            </div>
          )}

          <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Created by <span className="gradient-text font-semibold">Aman Sharma</span>
          </p>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-64">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-[var(--bg-primary)]/85 px-4 backdrop-blur-xl dark:border-slate-800/80 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <StudyverseLogo href="/" compact />
            </div>
            <BackButton fallbackHref="/" />
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden items-center gap-2.5 rounded-xl border border-slate-300/80 bg-white/70 px-3.5 py-2 text-xs text-slate-500 transition hover:border-blue-500/50 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400 sm:flex sm:w-72 md:w-80"
            >
              <Search className="h-3.5 w-3.5 text-blue-500" />
              <span className="flex-1 text-left">Search notes, PYQs, subjects...</span>
              <kbd className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800 sm:hidden"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5" />}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  if (!authenticated) {
                    router.push("/notifications");
                  } else {
                    setNotifOpen((o) => !o);
                  }
                }}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="glass-panel absolute right-0 mt-2 w-80 rounded-2xl p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold">Notifications</span>
                    <Link
                      href="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-blue-500 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="max-h-64 space-y-1.5 overflow-y-auto">
                    {(notifData?.notifications ?? []).slice(0, 5).map((n) => (
                      <Link
                        key={n.id}
                        href={n.link_url || "/notifications"}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl p-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800/70"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-slate-500 dark:text-slate-400">
                          {n.message}
                        </p>
                      </Link>
                    ))}
                    {(notifData?.notifications ?? []).length === 0 && (
                      <p className="py-4 text-center text-xs text-slate-500">
                        You are all caught up!
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {authenticated && profile ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/profile"
                  className="hidden items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 sm:inline-flex"
                >
                  <UserAvatar name={profile.full_name} avatarUrl={profile.avatar_url} size="xs" />
                  <span className="max-w-[120px] truncate">{profile.full_name}</span>
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-500 dark:border-slate-800 dark:text-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-200/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="hidden rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white sm:inline-flex"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>

          <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200/70 pt-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} AKTU Notes · B.Tech Study Ecosystem</p>
            <div className="creator-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-medium">
              <span>Created with</span>
              <span className="text-rose-500">♥</span>
              <span>by</span>
              <span className="gradient-text font-bold">Aman Sharma</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col bg-[var(--bg-secondary)] p-4 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <StudyverseLogo href="/" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">
                {STUDENT_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-blue-600/15 text-blue-500"
                          : "text-slate-600 dark:text-slate-300"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
                {(profile?.role === "contributor" || profile?.role === "admin") && (
                  <Link
                    href="/contributor"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300"
                  >
                    <UploadCloud className="h-4 w-4" />
                    Contributor Studio
                  </Link>
                )}
                {profile?.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-violet-400"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Console
                  </Link>
                )}
              </nav>
              <div className="mt-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                {authenticated && profile ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100/80 p-2.5 dark:bg-slate-900/70">
                    <Link
                      href="/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="min-w-0 flex-1"
                    >
                      <p className="truncate text-xs font-semibold">{profile.full_name}</p>
                      <p className="truncate text-[11px] text-emerald-500">Logged in · {profile.role}</p>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        signOut();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-500"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-xl border border-slate-300 py-2 text-center text-xs font-semibold dark:border-slate-700"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 py-2 text-center text-xs font-semibold text-white"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-slate-200/80 bg-[var(--bg-secondary)]/95 px-2 backdrop-blur-xl dark:border-slate-800/80 lg:hidden">
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl px-3 py-1 text-[11px] font-medium transition",
                active ? "text-blue-500" : "text-slate-500 dark:text-slate-400"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "scale-110 text-blue-500")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
