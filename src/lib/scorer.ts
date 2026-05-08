import type { ResumeData, ResumeScore, ScoreBreakdown } from "@/types/resume";

// Deterministic local score across all 5 dimensions. AI score can later override
// the formatting + keywordDensity dimensions for better accuracy.
export function computeLocalScore(
  resume: ResumeData,
  ai?: Partial<ScoreBreakdown>,
): ResumeScore {
  const p = resume.personalInfo;

  // 1. ATS Compatibility (25)
  let ats = 0;
  if (p.email) ats += 5;
  if (p.phone) ats += 4;
  if (p.fullName) ats += 4;
  if (p.location) ats += 3;
  if (p.linkedin) ats += 4;
  if (resume.summary && resume.summary.length > 80) ats += 5;
  ats = Math.min(25, ats);

  // 2. Content Quality (25): bullets with metrics
  const allBullets = resume.experience.flatMap((e) => e.bullets);
  const metricRe = /(\d+%|\$\s?\d+|\d+\s?(people|team|users|projects|clients|customers|hours|days|weeks|months|years|x))/i;
  const verbRe = /^(Led|Built|Increased|Reduced|Delivered|Launched|Designed|Developed|Implemented|Optimized|Created|Managed|Owned|Architected|Migrated|Drove|Improved|Shipped|Automated|Scaled|Spearheaded)/;
  let contentQuality = 0;
  for (const b of allBullets) {
    if (metricRe.test(b)) contentQuality += 3;
    if (verbRe.test(b.trim())) contentQuality += 2;
  }
  contentQuality = Math.min(25, contentQuality);

  // 3. Formatting (20) — AI judged, fallback heuristic
  const formatting =
    ai?.formatting ??
    Math.min(
      20,
      (resume.experience.length > 0 ? 8 : 0) +
        (resume.education.length > 0 ? 4 : 0) +
        (resume.skills.technical.length >= 3 ? 4 : 0) +
        (resume.summary.length > 80 ? 4 : 0),
    );

  // 4. Keyword density (20) — AI judged, fallback by skill count
  const keywordDensity =
    ai?.keywordDensity ??
    Math.min(20, resume.skills.technical.length * 2);

  // 5. Completeness (10)
  let completeness = 0;
  if (resume.experience.length >= 2) completeness += 3;
  if (resume.education.length >= 1) completeness += 3;
  if (resume.skills.technical.length >= 5) completeness += 4;
  completeness = Math.min(10, completeness);

  const breakdown: ScoreBreakdown = {
    atsCompatibility: ats,
    contentQuality,
    formatting,
    keywordDensity,
    completeness,
  };
  const total = Math.min(
    100,
    ats + contentQuality + formatting + keywordDensity + completeness,
  );

  const suggestions: string[] = [];
  if (!p.linkedin) suggestions.push("Add your LinkedIn URL to improve recruiter reach.");
  if (!resume.summary || resume.summary.length < 80)
    suggestions.push("Write a 3-4 sentence professional summary.");
  if (allBullets.length && contentQuality < 15)
    suggestions.push("Quantify your impact — add numbers, %, or $ to your bullets.");
  if (resume.skills.technical.length < 5)
    suggestions.push("List at least 5 technical skills relevant to your target role.");
  if (resume.experience.length < 2)
    suggestions.push("Add at least one more work experience entry.");

  return {
    total,
    breakdown,
    suggestions,
    missingKeywords: [],
    strengths: [],
  };
}

export function scoreColor(score: number): string {
  if (score >= 80) return "hsl(var(--score-good))";
  if (score >= 60) return "hsl(var(--score-mid))";
  return "hsl(var(--score-bad))";
}
