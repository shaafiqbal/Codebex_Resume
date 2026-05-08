import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ModernTemplate } from "@/components/preview/ModernTemplate";
import { ScoreCard } from "@/components/builder/ScoreCard";
import { computeLocalScore } from "@/lib/scorer";
import { aiEnhanceBullet, aiGenerateSummary, aiScoreResume } from "@/lib/ai";
import {
  emptyResume,
  type ResumeData,
  type ResumeScore,
  type WorkExperience,
  type Education,
} from "@/types/resume";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileCheck2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Eye,
} from "lucide-react";

export const Route = createFileRoute("/builder/$resumeId")({ component: Builder });

const STEPS = ["Personal", "Experience", "Education", "Skills", "Summary"] as const;

const uid = () => Math.random().toString(36).slice(2, 10);

function Builder() {
  const { resumeId } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ResumeData>(emptyResume());
  const [title, setTitle] = useState("Untitled Resume");
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [aiScoreLoading, setAiScoreLoading] = useState(false);
  const [aiOverride, setAiOverride] = useState<{
    formatting?: number;
    keywordDensity?: number;
    suggestions: string[];
    missingKeywords: string[];
    strengths: string[];
  }>({ suggestions: [], missingKeywords: [], strengths: [] });

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/login" });
  }, [authLoading, user, navigate]);

  // Load resume
  useEffect(() => {
    if (!user) return;
    supabase
      .from("resumes")
      .select("title,data")
      .eq("id", resumeId)
      .single()
      .then(({ data: row, error }) => {
        if (error || !row) {
          toast.error("Resume not found");
          navigate({ to: "/dashboard" });
          return;
        }
        setTitle(row.title);
        setData({ ...emptyResume(), ...((row.data ?? {}) as unknown as ResumeData) });
        setLoading(false);
      });
  }, [user, resumeId, navigate]);

  const score: ResumeScore = useMemo(() => {
    const local = computeLocalScore(data, aiOverride);
    return {
      ...local,
      suggestions: [...aiOverride.suggestions, ...local.suggestions].slice(0, 6),
      missingKeywords: aiOverride.missingKeywords,
      strengths: aiOverride.strengths,
    };
  }, [data, aiOverride]);

  // Debounced autosave
  const saveTimer = useRef<number | null>(null);
  useEffect(() => {
    if (loading || !user) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      setSaving(true);
      const { error } = await supabase
        .from("resumes")
        .update({
          title,
          data: data as never,
          score: score.total,
          status: score.total > 0 ? "active" : "draft",
        })
        .eq("id", resumeId);
      setSaving(false);
      if (error) toast.error(error.message);
    }, 700);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [data, title, score.total, resumeId, loading, user]);

  const update = (patch: Partial<ResumeData>) => setData((d) => ({ ...d, ...patch }));

  const runAiRescore = async () => {
    setAiScoreLoading(true);
    try {
      const res = await aiScoreResume(data, data.personalInfo.jobTitle);
      setAiOverride({
        formatting: res.formatting,
        keywordDensity: res.keywordDensity,
        suggestions: res.suggestions,
        missingKeywords: res.missingKeywords,
        strengths: res.strengths,
      });
      toast.success("AI score updated");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setAiScoreLoading(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background sticky top-0 z-30">
        <div className="container mx-auto flex h-14 items-center justify-between px-4 gap-4">
          <Link to="/dashboard" className="flex items-center gap-2 text-sm font-medium">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="max-w-xs h-8"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground hidden sm:inline">
              {saving ? "Saving…" : "Saved"}
            </span>
            <Button
              size="sm"
              variant="outline"
              className="lg:hidden"
              onClick={() => setShowPreview((s) => !s)}
            >
              <Eye className="h-4 w-4 mr-1" />
              {showPreview ? "Edit" : "Preview"}
            </Button>
            <Button asChild size="sm">
              <a href={`/print/${resumeId}`} target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-1" /> PDF
              </a>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 grid lg:grid-cols-[1fr_1fr] gap-6">
        {/* Left: forms */}
        <div className={showPreview ? "hidden lg:block" : ""}>
          <Stepper step={step} setStep={setStep} />
          <div className="rounded-2xl border bg-card p-6 mt-4">
            {step === 0 && <PersonalStep data={data} update={update} />}
            {step === 1 && <ExperienceStep data={data} update={update} />}
            {step === 2 && <EducationStep data={data} update={update} />}
            {step === 3 && <SkillsStep data={data} update={update} />}
            {step === 4 && <SummaryStep data={data} update={update} />}
          </div>
          <div className="mt-4 flex justify-between">
            <Button
              variant="outline"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            <Button
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              disabled={step === STEPS.length - 1}
            >
              Next <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Right: preview + score */}
        <div className={showPreview ? "" : "hidden lg:block"}>
          <div className="space-y-4 sticky top-20">
            <ScoreCard score={score} onAiRescore={runAiRescore} aiLoading={aiScoreLoading} />
            <div className="rounded-2xl border bg-muted/40 p-3 overflow-auto max-h-[calc(100vh-220px)]">
              <div
                style={{
                  transform: "scale(0.62)",
                  transformOrigin: "top left",
                  width: "210mm",
                }}
              >
                <ModernTemplate data={data} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stepper({ step, setStep }: { step: number; setStep: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto">
      {STEPS.map((label, i) => (
        <button
          key={label}
          onClick={() => setStep(i)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
            i === step
              ? "bg-primary text-primary-foreground"
              : i < step
              ? "bg-accent text-accent-foreground"
              : "bg-card border text-muted-foreground"
          }`}
        >
          <span
            className={`h-5 w-5 rounded-full border flex items-center justify-center text-[10px] font-bold ${
              i < step ? "bg-primary text-primary-foreground border-primary" : "border-current"
            }`}
          >
            {i < step ? <Check className="h-3 w-3" /> : i + 1}
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Steps ---------- */

interface StepProps {
  data: ResumeData;
  update: (p: Partial<ResumeData>) => void;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function PersonalStep({ data, update }: StepProps) {
  const p = data.personalInfo;
  const set = (k: keyof typeof p, v: string) =>
    update({ personalInfo: { ...p, [k]: v } });
  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Personal info</h2>
      <p className="text-sm text-muted-foreground">
        Recruiters check the top of your resume first. Fill it all out.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Full name" value={p.fullName} onChange={(v) => set("fullName", v)} placeholder="Jane Smith" />
        <Field label="Target job title" value={p.jobTitle} onChange={(v) => set("jobTitle", v)} placeholder="Senior Frontend Engineer" />
        <Field label="Email" value={p.email} onChange={(v) => set("email", v)} type="email" placeholder="jane@example.com" />
        <Field label="Phone" value={p.phone} onChange={(v) => set("phone", v)} placeholder="+1 555 123 4567" />
        <Field label="Location" value={p.location} onChange={(v) => set("location", v)} placeholder="Berlin, Germany" />
        <Field label="LinkedIn" value={p.linkedin} onChange={(v) => set("linkedin", v)} placeholder="linkedin.com/in/jane" />
        <Field label="Portfolio" value={p.portfolio} onChange={(v) => set("portfolio", v)} placeholder="janesmith.dev" />
        <Field label="GitHub" value={p.github} onChange={(v) => set("github", v)} placeholder="github.com/jane" />
      </div>
    </div>
  );
}

function ExperienceStep({ data, update }: StepProps) {
  const setExps = (e: WorkExperience[]) => update({ experience: e });
  const add = () =>
    setExps([
      ...data.experience,
      {
        id: uid(),
        company: "",
        role: "",
        location: "",
        startDate: "",
        endDate: "",
        isCurrentRole: false,
        bullets: [""],
      },
    ]);
  const updateOne = (id: string, patch: Partial<WorkExperience>) =>
    setExps(data.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const remove = (id: string) => setExps(data.experience.filter((e) => e.id !== id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Work experience</h2>
        <Button onClick={add} size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" /> Add role
        </Button>
      </div>
      {data.experience.length === 0 && (
        <p className="text-sm text-muted-foreground">Add your most recent role to start.</p>
      )}
      <div className="space-y-6">
        {data.experience.map((e) => (
          <div key={e.id} className="rounded-xl border p-4 space-y-3 relative">
            <button
              onClick={() => remove(e.id)}
              className="absolute top-3 right-3 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Role" value={e.role} onChange={(v) => updateOne(e.id, { role: v })} placeholder="Senior Engineer" />
              <Field label="Company" value={e.company} onChange={(v) => updateOne(e.id, { company: v })} placeholder="Acme Inc." />
              <Field label="Location" value={e.location} onChange={(v) => updateOne(e.id, { location: v })} placeholder="Remote" />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Start" value={e.startDate} onChange={(v) => updateOne(e.id, { startDate: v })} placeholder="Jan 2022" />
                <Field
                  label="End"
                  value={e.endDate}
                  onChange={(v) => updateOne(e.id, { endDate: v })}
                  placeholder={e.isCurrentRole ? "Present" : "Dec 2024"}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={e.isCurrentRole}
                onChange={(ev) => updateOne(e.id, { isCurrentRole: ev.target.checked })}
              />
              Current role
            </label>
            <BulletsEditor
              role={e.role}
              bullets={e.bullets}
              onChange={(b) => updateOne(e.id, { bullets: b })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function BulletsEditor({
  role,
  bullets,
  onChange,
}: {
  role: string;
  bullets: string[];
  onChange: (b: string[]) => void;
}) {
  const [busyIdx, setBusyIdx] = useState<number | null>(null);
  const set = (i: number, v: string) => onChange(bullets.map((b, idx) => (idx === i ? v : b)));
  const enhance = async (i: number) => {
    if (!bullets[i].trim()) return toast.error("Write a draft first");
    setBusyIdx(i);
    try {
      const { bullet } = await aiEnhanceBullet(role, bullets[i]);
      set(i, bullet);
      toast.success("Bullet enhanced");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusyIdx(null);
    }
  };
  return (
    <div className="space-y-2">
      <Label>Bullet points</Label>
      {bullets.map((b, i) => (
        <div key={i} className="flex gap-2">
          <Textarea
            value={b}
            onChange={(e) => set(i, e.target.value)}
            placeholder="Led a team of 5 engineers to ship X, increasing Y by 30%."
            className="min-h-[60px]"
          />
          <div className="flex flex-col gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => enhance(i)}
              disabled={busyIdx === i}
              title="AI enhance"
            >
              {busyIdx === i ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onChange(bullets.filter((_, idx) => idx !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      <Button size="sm" variant="ghost" onClick={() => onChange([...bullets, ""])}>
        <Plus className="h-4 w-4 mr-1" /> Add bullet
      </Button>
    </div>
  );
}

function EducationStep({ data, update }: StepProps) {
  const set = (eds: Education[]) => update({ education: eds });
  const add = () =>
    set([
      ...data.education,
      {
        id: uid(),
        institution: "",
        degree: "",
        field: "",
        graduationDate: "",
        gpa: "",
        honors: "",
      },
    ]);
  const updateOne = (id: string, patch: Partial<Education>) =>
    set(data.education.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const remove = (id: string) => set(data.education.filter((e) => e.id !== id));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Education</h2>
        <Button onClick={add} size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>
      <div className="space-y-4">
        {data.education.map((e) => (
          <div key={e.id} className="rounded-xl border p-4 space-y-3 relative">
            <button
              onClick={() => remove(e.id)}
              className="absolute top-3 right-3 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Institution" value={e.institution} onChange={(v) => updateOne(e.id, { institution: v })} />
              <Field label="Degree" value={e.degree} onChange={(v) => updateOne(e.id, { degree: v })} placeholder="B.S." />
              <Field label="Field" value={e.field} onChange={(v) => updateOne(e.id, { field: v })} placeholder="Computer Science" />
              <Field label="Graduation" value={e.graduationDate} onChange={(v) => updateOne(e.id, { graduationDate: v })} placeholder="May 2022" />
              <Field label="GPA" value={e.gpa ?? ""} onChange={(v) => updateOne(e.id, { gpa: v })} placeholder="3.8" />
              <Field label="Honors" value={e.honors ?? ""} onChange={(v) => updateOne(e.id, { honors: v })} placeholder="Cum laude" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsStep({ data, update }: StepProps) {
  const set = (k: keyof typeof data.skills, v: string) =>
    update({
      skills: {
        ...data.skills,
        [k]: v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    });
  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Skills</h2>
      <p className="text-sm text-muted-foreground">Comma-separated. List 5+ technical skills for best ATS scoring.</p>
      <div className="space-y-3">
        <div>
          <Label>Technical</Label>
          <Textarea
            defaultValue={data.skills.technical.join(", ")}
            onBlur={(e) => set("technical", e.target.value)}
            placeholder="React, TypeScript, Node.js, PostgreSQL, AWS"
          />
        </div>
        <div>
          <Label>Soft</Label>
          <Textarea
            defaultValue={data.skills.soft.join(", ")}
            onBlur={(e) => set("soft", e.target.value)}
            placeholder="Leadership, Communication"
          />
        </div>
        <div>
          <Label>Languages</Label>
          <Textarea
            defaultValue={data.skills.languages.join(", ")}
            onBlur={(e) => set("languages", e.target.value)}
            placeholder="English (native), German (B2)"
          />
        </div>
        <div>
          <Label>Certifications</Label>
          <Textarea
            defaultValue={data.skills.certifications.join(", ")}
            onBlur={(e) => set("certifications", e.target.value)}
            placeholder="AWS Solutions Architect"
          />
        </div>
      </div>
    </div>
  );
}

function SummaryStep({ data, update }: StepProps) {
  const [busy, setBusy] = useState(false);
  const generate = async () => {
    setBusy(true);
    try {
      const { summary } = await aiGenerateSummary(data, data.personalInfo.jobTitle);
      update({ summary });
      toast.success("Summary generated");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold">Professional summary</h2>
        <Button size="sm" variant="outline" onClick={generate} disabled={busy}>
          {busy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
          AI generate
        </Button>
      </div>
      <Textarea
        value={data.summary}
        onChange={(e) => update({ summary: e.target.value })}
        placeholder="3-4 sentences highlighting your most relevant experience and impact."
        className="min-h-[160px]"
      />
      <p className="text-xs text-muted-foreground flex items-center gap-2">
        <FileCheck2 className="h-3 w-3" /> Tip: include your target role and 2-3 quantifiable wins.
      </p>
    </div>
  );
}
