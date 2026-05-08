import type { ResumeData } from "@/types/resume";
import { Mail, Phone, MapPin, Linkedin, Globe, Github } from "lucide-react";

export function ModernTemplate({ data }: { data: ResumeData }) {
  const p = data.personalInfo;
  return (
    <div
      className="print-page bg-paper text-ink mx-auto"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: "16mm 18mm",
        fontFamily: "'DM Sans', system-ui, sans-serif",
        fontSize: "10.5pt",
        lineHeight: 1.45,
        color: "#0f172a",
      }}
    >
      <header style={{ borderBottom: "2px solid #4f46e5", paddingBottom: "10px" }}>
        <h1
          style={{
            fontFamily: "'Bricolage Grotesque', sans-serif",
            fontSize: "26pt",
            fontWeight: 700,
            letterSpacing: "-0.02em",
            margin: 0,
            color: "#0f172a",
          }}
        >
          {p.fullName || "Your Name"}
        </h1>
        {p.jobTitle && (
          <div style={{ fontSize: "12pt", color: "#4f46e5", marginTop: 2, fontWeight: 500 }}>
            {p.jobTitle}
          </div>
        )}
        <div
          style={{
            marginTop: 8,
            display: "flex",
            flexWrap: "wrap",
            gap: "6px 14px",
            fontSize: "9pt",
            color: "#475569",
          }}
        >
          {p.email && <Item icon={Mail} text={p.email} />}
          {p.phone && <Item icon={Phone} text={p.phone} />}
          {p.location && <Item icon={MapPin} text={p.location} />}
          {p.linkedin && <Item icon={Linkedin} text={p.linkedin} />}
          {p.portfolio && <Item icon={Globe} text={p.portfolio} />}
          {p.github && <Item icon={Github} text={p.github} />}
        </div>
      </header>

      {data.summary && (
        <Section title="Summary">
          <p style={{ margin: 0 }}>{data.summary}</p>
        </Section>
      )}

      {data.experience.length > 0 && (
        <Section title="Experience">
          {data.experience.map((e) => (
            <div key={e.id} style={{ marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <strong style={{ fontSize: "11pt" }}>{e.role || "Role"}</strong>
                <span style={{ fontSize: "9pt", color: "#475569" }}>
                  {e.startDate}{e.startDate && (e.endDate || e.isCurrentRole) ? " — " : ""}{e.isCurrentRole ? "Present" : e.endDate}
                </span>
              </div>
              <div style={{ fontSize: "10pt", color: "#475569" }}>
                {[e.company, e.location].filter(Boolean).join(" · ")}
              </div>
              {e.bullets.filter((b) => b.trim()).length > 0 && (
                <ul style={{ margin: "4px 0 0 0", paddingLeft: "18px" }}>
                  {e.bullets.filter((b) => b.trim()).map((b, i) => (
                    <li key={i} style={{ marginBottom: "2px" }}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </Section>
      )}

      {data.education.length > 0 && (
        <Section title="Education">
          {data.education.map((ed) => (
            <div key={ed.id} style={{ marginBottom: "8px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <strong style={{ fontSize: "11pt" }}>{ed.institution || "Institution"}</strong>
                <span style={{ fontSize: "9pt", color: "#475569" }}>{ed.graduationDate}</span>
              </div>
              <div style={{ fontSize: "10pt", color: "#475569" }}>
                {[ed.degree, ed.field].filter(Boolean).join(", ")}
                {ed.gpa ? ` · GPA ${ed.gpa}` : ""}
                {ed.honors ? ` · ${ed.honors}` : ""}
              </div>
            </div>
          ))}
        </Section>
      )}

      {(data.skills.technical.length > 0 ||
        data.skills.soft.length > 0 ||
        data.skills.languages.length > 0 ||
        data.skills.certifications.length > 0) && (
        <Section title="Skills">
          {data.skills.technical.length > 0 && (
            <SkillRow label="Technical" items={data.skills.technical} />
          )}
          {data.skills.soft.length > 0 && <SkillRow label="Soft" items={data.skills.soft} />}
          {data.skills.languages.length > 0 && (
            <SkillRow label="Languages" items={data.skills.languages} />
          )}
          {data.skills.certifications.length > 0 && (
            <SkillRow label="Certifications" items={data.skills.certifications} />
          )}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 14 }}>
      <h2
        style={{
          fontFamily: "'Bricolage Grotesque', sans-serif",
          fontSize: "11pt",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          color: "#4f46e5",
          margin: "0 0 6px 0",
          fontWeight: 700,
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function Item({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <Icon size={10} /> {text}
    </span>
  );
}

function SkillRow({ label, items }: { label: string; items: string[] }) {
  return (
    <div style={{ marginBottom: 3 }}>
      <strong style={{ fontSize: "10pt" }}>{label}: </strong>
      <span style={{ fontSize: "10pt" }}>{items.join(", ")}</span>
    </div>
  );
}
