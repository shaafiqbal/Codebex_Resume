import { supabase } from "@/integrations/supabase/client";
import type { ResumeData } from "@/types/resume";

async function call<T>(action: string, payload: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke("ai-resume", {
    body: { action, payload },
  });
  if (error) {
    const msg = error.message || "AI request failed";
    if (msg.includes("429")) throw new Error("Rate limit reached. Try again in a moment.");
    if (msg.includes("402")) throw new Error("AI credits exhausted. Add credits in workspace settings.");
    throw new Error(msg);
  }
  if ((data as any)?.error) throw new Error((data as any).error);
  return data as T;
}

export const aiEnhanceBullet = (role: string, bullet: string) =>
  call<{ bullet: string }>("enhanceBullet", { role, bullet });

export const aiGenerateSummary = (resume: ResumeData, targetJobTitle: string) =>
  call<{ summary: string }>("generateSummary", { resume, targetJobTitle });

export const aiScoreResume = (resume: ResumeData, targetJobTitle: string) =>
  call<{
    formatting: number;
    keywordDensity: number;
    suggestions: string[];
    missingKeywords: string[];
    strengths: string[];
  }>("scoreResume", { resume, targetJobTitle });

export const aiParseResume = (rawText: string) =>
  call<Partial<ResumeData>>("parseResume", { rawText });
