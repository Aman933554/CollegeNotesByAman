"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import { useRouter } from "next/navigation";

export function useAuthProfile() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const query = useQuery<{ profile: Profile | null; authenticated: boolean }>({
    queryKey: ["auth-profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile");
      if (res.status === 401 || res.status === 503) {
        return { profile: null, authenticated: false };
      }
      if (!res.ok) {
        return { profile: null, authenticated: false };
      }
      const data = await res.json();
      return { profile: data.profile ?? null, authenticated: Boolean(data.profile) };
    },
    staleTime: 2 * 60 * 1000,
  });

  const signOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    queryClient.setQueryData(["auth-profile"], { profile: null, authenticated: false });
    queryClient.invalidateQueries();
    router.push("/login");
    router.refresh();
  };

  return {
    ...query,
    profile: query.data?.profile ?? null,
    authenticated: query.data?.authenticated ?? false,
    signOut,
  };
}
