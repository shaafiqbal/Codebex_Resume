import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { ModernTemplate } from "@/components/preview/ModernTemplate";
import { emptyResume, type ResumeData } from "@/types/resume";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/print/$resumeId")({ component: PrintPage });

function PrintPage() {
  const { resumeId } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ResumeData | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("resumes")
      .select("data")
      .eq("id", resumeId)
      .single()
      .then(({ data: row, error }) => {
        if (error || !row) return;
        setData({ ...emptyResume(), ...((row.data ?? {}) as unknown as ResumeData) });
      });
  }, [user, resumeId]);

  useEffect(() => {
    if (data) {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
  }, [data]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="bg-muted/30 min-h-screen py-6 print:bg-white print:py-0">
      <div className="no-print fixed top-3 right-3 z-50 flex gap-2">
        <button
          onClick={() => window.print()}
          className="rounded-md bg-primary text-primary-foreground px-3 py-1.5 text-sm font-medium shadow"
        >
          Print / Save PDF
        </button>
        <button
          onClick={() => window.close()}
          className="rounded-md border bg-card px-3 py-1.5 text-sm font-medium"
        >
          Close
        </button>
      </div>
      <ModernTemplate data={data} />
    </div>
  );
}
