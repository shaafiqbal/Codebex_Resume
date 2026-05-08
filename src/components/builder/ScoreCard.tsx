import type { ResumeScore } from "@/types/resume";
import { CheckCircle2, AlertCircle, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ScoreCard({
  score,
  onAiRescore,
  aiLoading,
}: {
  score: ResumeScore;
  onAiRescore: () => void;
  aiLoading: boolean;
}) {
  const color =
    score.total >= 80
      ? "var(--score-good)"
      : score.total >= 60
      ? "var(--score-mid)"
      : "var(--score-bad)";

  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - score.total / 100);

  const rows: [string, number, number][] = [
    ["ATS Compatibility", score.breakdown.atsCompatibility, 25],
    ["Content Quality", score.breakdown.contentQuality, 25],
    ["Formatting", score.breakdown.formatting, 20],
    ["Keyword Density", score.breakdown.keywordDensity, 20],
    ["Completeness", score.breakdown.completeness, 10],
  ];

  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="flex items-center gap-4">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--secondary)" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeDasharray={circ}
              strokeDashoffset={offset}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 600ms ease, stroke 400ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-mono text-3xl font-bold tabular-nums" style={{ color }}>
              {score.total}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">/ 100</div>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          {rows.map(([label, val, max]) => (
            <div key={label}>
              <div className="flex justify-between text-[11px]">
                <span>{label}</span>
                <span className="font-mono text-muted-foreground">
                  {val}/{max}
                </span>
              </div>
              <div className="h-1 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${(val / max) * 100}%`,
                    background: color,
                    transition: "width 400ms ease",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <Button
        onClick={onAiRescore}
        disabled={aiLoading}
        size="sm"
        variant="outline"
        className="w-full mt-4"
      >
        {aiLoading ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4 mr-2" />
        )}
        AI re-score
      </Button>

      {score.suggestions.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Suggestions
          </div>
          {score.suggestions.slice(0, 5).map((s, i) => (
            <div key={i} className="flex gap-2 text-xs">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}

      {score.missingKeywords.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Missing keywords
          </div>
          <div className="flex flex-wrap gap-1.5">
            {score.missingKeywords.map((k) => (
              <span
                key={k}
                className="rounded-full bg-accent text-accent-foreground px-2 py-0.5 text-[11px] font-medium"
              >
                {k}
              </span>
            ))}
          </div>
        </div>
      )}

      {score.strengths.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Strengths
          </div>
          {score.strengths.slice(0, 3).map((s, i) => (
            <div key={i} className="flex gap-2 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
