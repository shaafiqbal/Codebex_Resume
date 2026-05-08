import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Sparkles, FileCheck2, Gauge, Upload, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

function ScoreCounter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1800);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(eased * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="font-mono text-7xl md:text-8xl font-bold text-primary tabular-nums">
      {n}
      <span className="text-muted-foreground text-3xl">/100</span>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen">
      <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-30">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-bold">
            <FileCheck2 className="h-6 w-6 text-primary" />
            Resume.Builder
          </Link>
          <nav className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground">
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link to="/signup">Get started <ArrowRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </nav>
        </div>
      </header>

      <section className="container mx-auto px-4 py-20 md:py-28 grid md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border bg-accent/40 px-3 py-1 text-xs font-medium text-accent-foreground">
            <Sparkles className="h-3 w-3" /> AI-powered · ATS-optimized
          </div>
          <h1 className="mt-6 font-display text-5xl md:text-6xl font-bold leading-[1.05] tracking-tight">
            Build resumes that <span className="text-primary">get you hired.</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-lg">
            Score 100/100 on ATS systems. Live AI scoring, smart bullet rewrites,
            and instant PDF export — every time.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/signup">Build my resume free</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/login">I already have an account</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            10,000+ resumes built · Average score: 96/100
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative"
        >
          <div className="rounded-3xl border bg-card p-8 shadow-2xl">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Your ATS Score
            </div>
            <div className="mt-2"><ScoreCounter /></div>
            <div className="mt-6 space-y-3">
              {[
                ["ATS Compatibility", 25, 25],
                ["Content Quality", 25, 25],
                ["Formatting", 19, 20],
                ["Keyword Density", 20, 20],
                ["Completeness", 11, 10],
              ].map(([label, val, max]) => (
                <div key={label as string}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{label}</span>
                    <span className="font-mono text-muted-foreground">
                      {val as number}/{max as number}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${((val as number) / (max as number)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      <section className="container mx-auto px-4 py-20 grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Sparkles,
            title: "AI-rewritten bullets",
            body: "Turn weak job descriptions into impact-driven bullets with metrics and action verbs.",
          },
          {
            icon: Gauge,
            title: "Live 100-point score",
            body: "Watch your score climb as you edit. Get specific suggestions, not generic tips.",
          },
          {
            icon: Upload,
            title: "Upload to import",
            body: "Drag in your old PDF or DOCX — we extract everything and let you optimize from there.",
          },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl border bg-card p-6">
            <f.icon className="h-6 w-6 text-primary" />
            <h3 className="mt-4 font-display text-xl font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>

      <footer className="border-t mt-20">
        <div className="container mx-auto px-4 py-8 text-sm text-muted-foreground flex justify-between">
          <span>© {new Date().getFullYear()} Resume.Builder</span>
          <span>Built with ❤️ on Lovable</span>
        </div>
      </footer>
    </div>
  );
}
