import Link from "next/link";
import { MailCheck } from "lucide-react";
import { StudyverseLogo } from "@/components/brand/logo";
import { BackButton } from "@/components/ui/back-button";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
      <div className="w-full max-w-md space-y-5 text-center">
        <div className="flex items-center justify-between">
          <BackButton fallbackHref="/login" />
          <StudyverseLogo href="/" />
        </div>
        <Card className="p-6 space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">Check Your Email Inbox</h1>
          <p className="text-xs leading-relaxed text-slate-500">
            We have sent a verification link to your registered email address. Click the link
            to activate your STUDYVERSE student account and access your personalized dashboard.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link href="/login">
              <Button size="sm">Proceed to Login</Button>
            </Link>
            <Link href="/">
              <Button size="sm" variant="outline">Back Home</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
