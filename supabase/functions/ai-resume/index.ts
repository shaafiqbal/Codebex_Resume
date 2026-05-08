// Lovable AI Gateway proxy for resume operations.
// Actions: enhanceBullet, generateSummary, scoreResume, parseResume
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash";

async function callAI(body: unknown) {
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");
  const resp = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const txt = await resp.text();
    throw new Error(`AI gateway ${resp.status}: ${txt}`);
  }
  return resp.json();
}

function getToolArgs(json: any): any {
  const call = json?.choices?.[0]?.message?.tool_calls?.[0];
  if (!call) throw new Error("No tool call returned");
  return JSON.parse(call.function.arguments);
}

function getText(json: any): string {
  return json?.choices?.[0]?.message?.content?.trim() ?? "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { action, payload } = await req.json();

    if (action === "enhanceBullet") {
      const { role, bullet } = payload;
      const json = await callAI({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You rewrite resume bullet points so they are ATS-optimized: start with a strong action verb, include a quantifiable metric, and stay under 200 characters. Return only the rewritten bullet, no quotes.",
          },
          {
            role: "user",
            content: `Role: ${role || "professional"}\nOriginal bullet: ${bullet}\n\nRewrite this bullet to be impact-driven with a metric.`,
          },
        ],
      });
      return Response.json({ bullet: getText(json) }, { headers: corsHeaders });
    }

    if (action === "generateSummary") {
      const { resume, targetJobTitle } = payload;
      const json = await callAI({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You write professional resume summaries: 3-4 sentences, first person implied (no 'I'), packed with relevant skills and quantifiable achievements. ATS-friendly. Return only the summary text.",
          },
          {
            role: "user",
            content: `Target role: ${targetJobTitle || resume.personalInfo?.jobTitle || "the role above"}\nResume data:\n${JSON.stringify(resume).slice(0, 6000)}`,
          },
        ],
      });
      return Response.json({ summary: getText(json) }, { headers: corsHeaders });
    }

    if (action === "scoreResume") {
      const { resume, targetJobTitle } = payload;
      const json = await callAI({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "You are an expert ATS resume reviewer. Judge formatting (clarity, parallel structure, conciseness) out of 20 and keyword alignment to the target role out of 20. Always call the report_score tool.",
          },
          {
            role: "user",
            content: `Target role: ${targetJobTitle || "the role implied by the resume"}\nResume:\n${JSON.stringify(resume).slice(0, 8000)}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_score",
              description: "Return AI-judged score components and feedback.",
              parameters: {
                type: "object",
                properties: {
                  formatting: { type: "number", minimum: 0, maximum: 20 },
                  keywordDensity: { type: "number", minimum: 0, maximum: 20 },
                  suggestions: { type: "array", items: { type: "string" }, maxItems: 5 },
                  missingKeywords: { type: "array", items: { type: "string" }, maxItems: 8 },
                  strengths: { type: "array", items: { type: "string" }, maxItems: 5 },
                },
                required: ["formatting", "keywordDensity", "suggestions", "missingKeywords", "strengths"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_score" } },
      });
      return Response.json(getToolArgs(json), { headers: corsHeaders });
    }

    if (action === "parseResume") {
      const { rawText } = payload;
      const json = await callAI({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "Parse the raw resume text into structured JSON. Be conservative — leave empty fields blank rather than inventing data. Always call the return_resume tool.",
          },
          { role: "user", content: rawText.slice(0, 20000) },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "return_resume",
              description: "Return structured resume data.",
              parameters: {
                type: "object",
                properties: {
                  personalInfo: {
                    type: "object",
                    properties: {
                      fullName: { type: "string" },
                      email: { type: "string" },
                      phone: { type: "string" },
                      location: { type: "string" },
                      linkedin: { type: "string" },
                      portfolio: { type: "string" },
                      github: { type: "string" },
                      jobTitle: { type: "string" },
                    },
                    required: ["fullName", "email", "phone", "location", "linkedin", "portfolio", "github", "jobTitle"],
                    additionalProperties: false,
                  },
                  summary: { type: "string" },
                  experience: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        company: { type: "string" },
                        role: { type: "string" },
                        location: { type: "string" },
                        startDate: { type: "string" },
                        endDate: { type: "string" },
                        isCurrentRole: { type: "boolean" },
                        bullets: { type: "array", items: { type: "string" } },
                      },
                      required: ["company", "role", "location", "startDate", "endDate", "isCurrentRole", "bullets"],
                      additionalProperties: false,
                    },
                  },
                  education: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        institution: { type: "string" },
                        degree: { type: "string" },
                        field: { type: "string" },
                        graduationDate: { type: "string" },
                        gpa: { type: "string" },
                        honors: { type: "string" },
                      },
                      required: ["institution", "degree", "field", "graduationDate"],
                      additionalProperties: false,
                    },
                  },
                  skills: {
                    type: "object",
                    properties: {
                      technical: { type: "array", items: { type: "string" } },
                      soft: { type: "array", items: { type: "string" } },
                      languages: { type: "array", items: { type: "string" } },
                      certifications: { type: "array", items: { type: "string" } },
                    },
                    required: ["technical", "soft", "languages", "certifications"],
                    additionalProperties: false,
                  },
                },
                required: ["personalInfo", "summary", "experience", "education", "skills"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "return_resume" } },
      });
      return Response.json(getToolArgs(json), { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    const status = msg.includes("429") ? 429 : msg.includes("402") ? 402 : 500;
    console.error("ai-resume error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
