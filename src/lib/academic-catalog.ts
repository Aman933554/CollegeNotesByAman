import type {
  AcademicYear,
  Branch,
  ResourceCategory,
  Semester,
  Subject,
} from "@/types/database";
import { AKTU_SYLLABUS_BLUEPRINTS } from "@/lib/aktu-syllabus-data";

export const ACADEMIC_BRANCH_DESCRIPTORS = [
  {
    code: "CSE",
    name: "B.Tech Computer Science & Engineering",
    shortName: "B.Tech CSE",
    highlights: ["Data Structures & Algorithms", "Operating Systems", "DBMS & SQL", "Computer Networks", "Compiler Design"],
  },
  {
    code: "CSE-AIML",
    name: "B.Tech CSE (Artificial Intelligence & Machine Learning)",
    shortName: "CSE (AI & ML)",
    highlights: ["Foundations of AI", "Machine Learning", "Deep Learning & Neural Nets", "NLP & Computer Vision", "Generative AI & LLMs"],
  },
] as const;

export const ACADEMIC_YEAR_MAP = [
  {
    year: 1,
    label: "1st Year",
    semesters: [1, 2],
    focus: "Engineering Maths, C Programming, Physics, Chemistry & Python Foundations",
  },
  {
    year: 2,
    label: "2nd Year",
    semesters: [3, 4],
    focus: "DSA, COA, Discrete Structures, OS, TAFL, Java & Stats for ML",
  },
  {
    year: 3,
    label: "3rd Year",
    semesters: [5, 6],
    focus: "DBMS, DAA, Machine Learning, Deep Learning, NLP, SE & Computer Networks",
  },
  {
    year: 4,
    label: "4th Year",
    semesters: [7, 8],
    focus: "AI, Cloud Computing, Computer Vision, GenAI/LLMs, MLOps & Distributed Systems",
  },
] as const;

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  notes: "Subject Notes",
  pyq: "PYQ Paper",
  assignment: "Assignment",
  "lab-manual": "Lab Manual",
  "practical-file": "Practical File",
  viva: "Viva Questions",
  "lab-program": "Lab Program",
  "project-report": "Project Report",
  "previous-lab-paper": "Previous Lab Paper",
  syllabus: "Syllabus",
  book: "Reference Book",
};

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
];

export const MAX_UPLOAD_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const BRANCHES: Branch[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    code: "CSE",
    name: "B.Tech Computer Science & Engineering",
    short_name: "B.Tech CSE",
    description: "Core Computer Science covering DSA, OS, DBMS, Computer Networks, Compiler Design, Cloud, and Software Engineering.",
    icon: "Code2",
    display_order: 1,
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    code: "CSE-AIML",
    name: "B.Tech CSE (Artificial Intelligence & Machine Learning)",
    short_name: "CSE (AI & ML)",
    description: "Specialized CS track covering Core CS plus Machine Learning, Deep Learning, NLP, Computer Vision, and Generative AI.",
    icon: "BrainCircuit",
    display_order: 2,
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
  },
];

const YEARS: AcademicYear[] = [
  { id: "00000000-0000-4000-8000-000000000201", year_number: 1, name: "1st Year", description: "Engineering Foundations, C Programming, Maths, Physics & Python", is_active: true },
  { id: "00000000-0000-4000-8000-000000000202", year_number: 2, name: "2nd Year", description: "DSA, COA, Discrete Structures, OS, TAFL & Java", is_active: true },
  { id: "00000000-0000-4000-8000-000000000203", year_number: 3, name: "3rd Year", description: "DBMS, DAA, Machine Learning, Deep Learning, SE & CN", is_active: true },
  { id: "00000000-0000-4000-8000-000000000204", year_number: 4, name: "4th Year", description: "AI, Cloud, Computer Vision, GenAI, MLOps & Distributed Systems", is_active: true },
];

const SEMESTERS: Semester[] = [
  { id: "00000000-0000-4000-8000-000000000301", academic_year_id: YEARS[0].id, semester_number: 1, name: "Semester 1", term_type: "odd", is_active: true },
  { id: "00000000-0000-4000-8000-000000000302", academic_year_id: YEARS[0].id, semester_number: 2, name: "Semester 2", term_type: "even", is_active: true },
  { id: "00000000-0000-4000-8000-000000000303", academic_year_id: YEARS[1].id, semester_number: 3, name: "Semester 3", term_type: "odd", is_active: true },
  { id: "00000000-0000-4000-8000-000000000304", academic_year_id: YEARS[1].id, semester_number: 4, name: "Semester 4", term_type: "even", is_active: true },
  { id: "00000000-0000-4000-8000-000000000305", academic_year_id: YEARS[2].id, semester_number: 5, name: "Semester 5", term_type: "odd", is_active: true },
  { id: "00000000-0000-4000-8000-000000000306", academic_year_id: YEARS[2].id, semester_number: 6, name: "Semester 6", term_type: "even", is_active: true },
  { id: "00000000-0000-4000-8000-000000000307", academic_year_id: YEARS[3].id, semester_number: 7, name: "Semester 7", term_type: "odd", is_active: true },
  { id: "00000000-0000-4000-8000-000000000308", academic_year_id: YEARS[3].id, semester_number: 8, name: "Semester 8", term_type: "even", is_active: true },
];

const CATEGORIES: ResourceCategory[] = [
  { id: "00000000-0000-4000-8000-000000000401", slug: "notes", name: "Subject Notes", group_type: "notes", description: "Unit-wise handwritten & typed lecture notes", icon: "BookOpen", display_order: 1 },
  { id: "00000000-0000-4000-8000-000000000402", slug: "pyq", name: "Previous Year Question Papers", group_type: "pyq", description: "Mid-sem & End-sem university question papers", icon: "FileQuestion", display_order: 2 },
  { id: "00000000-0000-4000-8000-000000000403", slug: "assignment", name: "Assignments & Solutions", group_type: "assignments", description: "Coursework assignments and solved problem sets", icon: "ClipboardList", display_order: 3 },
  { id: "00000000-0000-4000-8000-000000000404", slug: "lab-manual", name: "Lab Manuals", group_type: "practicals", description: "Official laboratory manuals", icon: "FlaskConical", display_order: 4 },
  { id: "00000000-0000-4000-8000-000000000405", slug: "practical-file", name: "Practical Files", group_type: "practicals", description: "Completed practical files", icon: "FileCode2", display_order: 5 },
  { id: "00000000-0000-4000-8000-000000000406", slug: "viva", name: "Viva Questions", group_type: "practicals", description: "Frequently asked viva Q&A", icon: "MessageSquareQuote", display_order: 6 },
];

const SUBJECTS: Subject[] = AKTU_SYLLABUS_BLUEPRINTS.map((bp, idx) => {
  const branch = bp.branchCode === "CSE" ? BRANCHES[0] : BRANCHES[1];
  const semester = SEMESTERS[bp.semNumber - 1];
  const id = `00000000-0000-4000-8000-00000000${String(501 + idx).padStart(4, "0")}`;
  return {
    id,
    branch_id: branch.id,
    semester_id: semester.id,
    code: bp.code,
    name: bp.name,
    short_name: bp.shortName,
    credits: bp.credits,
    university: "AKTU",
    description: bp.description,
    syllabus_pdf_url: null,
    is_elective: false,
    is_active: true,
    branch,
    semester,
    units: bp.units.map((u) => ({
      id: `${id}-u${u.n}`,
      subject_id: id,
      unit_number: u.n,
      title: u.title,
      topics: u.topics,
      description: null,
      lecture_hours: u.hours,
    })),
  };
});

export const DEFAULT_ACADEMIC_CATALOG = {
  branches: BRANCHES,
  academicYears: YEARS,
  semesters: SEMESTERS,
  categories: CATEGORIES,
  subjects: SUBJECTS,
};
