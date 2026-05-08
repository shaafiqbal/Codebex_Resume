import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { aiParseResume } from "@/lib/ai";
import { emptyResume, type ResumeData } from "@/types/resume";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, Upload as UploadIcon } from "lucide-react";

export const Route = createFileRoute("/upload")({ component: UploadPage });

async function extractText(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth/mammoth.browser");
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    return res.value;
  }
  if (lower.endsWith(".pdf")) {
    const pdfjs: any = await import("pdfjs-dist");
    const workerSrc = (await import("pdfjs-dist/build/pdf.worker.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
    const buf = await file.arrayBuffer();
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((it: any) => it.str).join(" ") + "\n";
    }
    return text;
  }
  if (lower.endsWith(".txt")) return await file.text();
  throw new Error("Unsupported file type. Upload PDF, DOCX, or TXT.");
}

function UploadPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"idle" | "extract" | "ai" | "save">("idle");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const handle = async (file: File) => {
    if (!user) return;
    setBusy(true);
    try {
      setStep("extract");
      const text = await extractText(file);
      if (!text.trim()) throw new Error("Couldn't extract text from file");

      setStep("ai");
      const parsed = await aiParseResume(text);
      const merged: ResumeData = {
        ...emptyResume(),
        ...parsed,
        experience: (parsed.experience ?? []).map((e: any) => ({
          ...e,
          id: Math.random().toString(36).slice(2, 10),
          bullets: e.bullets ?? [],
        })),
        education: (parsed.education ?? []).map((e: any) => ({
          ...e,
          id: Math.random().toString(36).slice(2, 10),
        })),
        skills: { ...emptyResume().skills, ...(parsed.skills ?? {}) },
      };

      setStep("save");
      const { data, error } = await supabase
        .from("resumes")
        .insert({
          user_id: user.id,
          title: merged.personalInfo.fullName
            ? `${merged.personalInfo.fullName} — Resume`
            : "Imported Resume",
          data: merged as never,
        })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Save failed");
      toast.success("Resume imported!");
      navigate({ to: "/builder/$resumeId", params: { resumeId: data.id } });
    } catch (e: any) {
      toast.error(e.message);
      setBusy(false);
      setStep("idle");
    }
  };

  if (loading) return null;

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="container mx-auto h-14 flex items-center px-4">
          <Link to="/dashboard" className="flex items-center gap-2 text-sm font-medium">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>
      </header>
      <main className="container mx-auto px-4 py-16 max-w-2xl">
        <h1 className="font-display text-3xl font-bold">Import your existing resume</h1>
        <p className="text-muted-foreground mt-1">
          Upload a PDF or DOCX — we'll parse it with AI and pre-fill the builder.
        </p>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handle(f);
          }}
          className={`mt-8 block rounded-2xl border-2 border-dashed p-16 text-center cursor-pointer transition-colors ${
            drag ? "border-primary bg-accent/40" : "border-muted-foreground/30 hover:border-primary"
          } ${busy ? "pointer-events-none opacity-70" : ""}`}
        >
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handle(f);
            }}
          />
          {busy ? (
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div className="font-medium">
                {step === "extract" && "Extracting text…"}
                {step === "ai" && "AI parsing your resume…"}
                {step === "save" && "Saving…"}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <UploadIcon className="h-10 w-10 text-muted-foreground" />
              <div className="font-medium">Drop a file here, or click to browse</div>
              <div className="text-xs text-muted-foreground">PDF · DOCX · TXT — up to 10MB</div>
            </div>
          )}
        </label>

        <div className="mt-6 text-center">
          <Button variant="ghost" asChild>
            <Link to="/dashboard">Or start from scratch</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
