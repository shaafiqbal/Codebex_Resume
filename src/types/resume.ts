export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  portfolio: string;
  github: string;
  jobTitle: string;
}

export interface WorkExperience {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrentRole: boolean;
  bullets: string[];
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field: string;
  graduationDate: string;
  gpa?: string;
  honors?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  tech: string[];
  link?: string;
}

export interface ResumeSkills {
  technical: string[];
  soft: string[];
  languages: string[];
  certifications: string[];
}

export interface ResumeData {
  personalInfo: PersonalInfo;
  summary: string;
  experience: WorkExperience[];
  education: Education[];
  skills: ResumeSkills;
  projects: Project[];
  awards: string[];
}

export interface ScoreBreakdown {
  atsCompatibility: number;
  contentQuality: number;
  formatting: number;
  keywordDensity: number;
  completeness: number;
}

export interface ResumeScore {
  total: number;
  breakdown: ScoreBreakdown;
  suggestions: string[];
  missingKeywords: string[];
  strengths: string[];
}

export const emptyResume = (): ResumeData => ({
  personalInfo: {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    portfolio: "",
    github: "",
    jobTitle: "",
  },
  summary: "",
  experience: [],
  education: [],
  skills: { technical: [], soft: [], languages: [], certifications: [] },
  projects: [],
  awards: [],
});
