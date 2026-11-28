import { NextResponse } from "next/server";
import {
  isGeminiConfigured,
  isResendConfigured,
  isSmtpConfigured,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "STUDYVERSE",
    integrations: {
      supabaseConfigured: isSupabaseConfigured(),
      supabaseAdminConfigured: isSupabaseAdminConfigured(),
      geminiConfigured: isGeminiConfigured(),
      resendConfigured: isResendConfigured(),
      smtpConfigured: isSmtpConfigured(),
    },
  });
}
