import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { FileCheck2, Plus, Trash2, LogOut, FileText, Upload } from "lucide-react";
import { emptyResume } from "@/types/resume";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

interface ResumeRow {
  id: string;
  title: string;
  score: number;
  status: string;
  updated_at: string;
}

function Dashboard() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("resumes")
      .select("id,title,score,status,updated_at")
      .order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error(error.message);
        else setResumes(data ?? []);
      });
  }, [user]);

  const createResume = async () => {
    if (!user) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("resumes")
      .insert({
        user_id: user.id,
        title: "Untitled Resume",
        data: emptyResume() as never,
      })
      .select("id")
      .single();
    setBusy(false);
    if (error || !data) return toast.error(error?.message ?? "Failed to create");
    navigate({ to: "/builder/$resumeId", params: { resumeId: data.id } });
  };

  const deleteResume = async (id: string) => {
    const prev = resumes;
    setResumes((r) => r.filter((x) => x.id !== id));
    const { error } = await supabase.from("resumes").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      setResumes(prev);
    }
  };

  if (loading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b sticky top-0 z-30 bg-background/80 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
            <FileCheck2 className="h-6 w-6 text-primary" /> Resume.Builder
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={async () => { await signOut(); navigate({ to: "/" }); }}>
              <LogOut className="h-4 w-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold">Your resumes</h1>
            <p className="text-muted-foreground mt-1">Build, score, and export.</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link to="/upload"><Upload className="h-4 w-4 mr-2" /> Upload</Link>
            </Button>
            <Button onClick={createResume} disabled={busy}>
              <Plus className="h-4 w-4 mr-2" /> New resume
            </Button>
          </div>
        </div>

        {resumes.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card p-16 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground" />
            <h2 className="mt-4 font-display text-xl font-semibold">No resumes yet</h2>
            <p className="text-muted-foreground mt-1">Create your first resume to get started.</p>
            <Button className="mt-6" onClick={createResume} disabled={busy}>
              <Plus className="h-4 w-4 mr-2" /> Create your first resume
            </Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.map((r) => (
              <div key={r.id} className="group rounded-2xl border bg-card p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{r.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Updated {new Date(r.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div
                    className="font-mono text-2xl font-bold tabular-nums"
                    style={{
                      color:
                        r.score >= 80
                          ? "var(--score-good)"
                          : r.score >= 60
                          ? "var(--score-mid)"
                          : "var(--score-bad)",
                    }}
                  >
                    {r.score}
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <Button asChild size="sm" variant="outline" className="flex-1">
                    <Link to="/builder/$resumeId" params={{ resumeId: r.id }}>Edit</Link>
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <a href={`/print/${r.id}`} target="_blank" rel="noopener noreferrer" aria-label="Download PDF">PDF</a>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteResume(r.id)}
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
