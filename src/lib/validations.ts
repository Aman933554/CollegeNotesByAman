import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
    email: z.string().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    collegeName: z.string().min(2, "College name is required").max(150),
    university: z.string().min(2, "University name is required").max(100),
    state: z.string().min(2, "State is required").max(80),
    branchId: z.string().min(1, "Please select your branch"),
    academicYearId: z.string().min(1, "Please select your academic year"),
    semesterId: z.string().min(1, "Please select your current semester"),
    referralCode: z.string().max(24).optional(),
    acceptTerms: z.literal(true, {
      error: "Please accept Terms & Conditions and Privacy Policy",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileUpdateSchema = z.object({
  full_name: z.string().min(2).max(100),
  college_name: z.string().max(150).optional().nullable(),
  university: z.string().max(100).optional().nullable(),
  state: z.string().max(80).optional().nullable(),
  avatar_url: z.string().url().optional().nullable().or(z.literal("")),
  branch_id: z.string().uuid().optional().nullable(),
  academic_year_id: z.string().uuid().optional().nullable(),
  semester_id: z.string().uuid().optional().nullable(),
  enrollment_number: z.string().max(50).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  weekly_goal_target: z.coerce.number().int().min(1).max(50).optional(),
});

export const resourceMetadataSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(180),
  description: z.string().max(1500).optional().default(""),
  category_id: z.string().uuid("Select a valid category"),
  resource_type: z.string().min(2).max(60),
  branch_id: z.string().uuid("Select a valid branch"),
  academic_year_id: z.string().uuid("Select a valid academic year"),
  semester_id: z.string().uuid("Select a valid semester"),
  subject_id: z.string().uuid("Select a valid subject"),
  unit_id: z.string().uuid().optional().nullable(),
  university: z.string().max(100).optional().default("AKTU"),
  exam_year: z.coerce.number().int().min(2005).max(2035).optional().nullable(),
  exam_session: z.enum(["odd", "even"]).optional().nullable(),
  exam_type: z.enum(["mid-sem", "end-sem", "internal", "practical"]).optional().nullable(),
  topics: z.array(z.string().max(80)).optional().default([]),
  tags: z.array(z.string().max(50)).optional().default([]),
});

export const ratingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  review: z.string().max(500).optional(),
});

export const reportSchema = z.object({
  reason: z.enum([
    "Broken or unreadable PDF",
    "Wrong subject or semester",
    "Outdated syllabus content",
    "Copyright / inappropriate content",
    "Other",
  ]),
  details: z.string().max(500).optional(),
});

export const contributorApplicationSchema = z.object({
  college_name: z.string().min(2).max(150),
  branch_id: z.string().uuid().optional().nullable(),
  semester_id: z.string().uuid().optional().nullable(),
  motivation: z.string().min(20, "Tell us a bit more about how you will contribute").max(1000),
  sample_work_url: z.string().url("Provide a valid URL").optional().or(z.literal("")),
});

export const aiChatSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  message: z.string().min(1, "Message cannot be empty").max(6000),
  mode: z.enum(["assistant", "exam_prep"]).default("assistant"),
  actionType: z
    .enum([
      "chat",
      "explain_concept",
      "summarize_notes",
      "short_notes",
      "generate_mcqs",
      "practice_questions",
      "explain_code",
      "exam_prep_plan",
    ])
    .default("chat"),
  subjectName: z.string().max(160).optional(),
  subjectCode: z.string().max(40).optional(),
  semesterName: z.string().max(60).optional(),
  branchName: z.string().max(120).optional(),
  subjectId: z.string().uuid().optional().nullable(),
  semesterId: z.string().uuid().optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  weakTopics: z.array(z.string()).optional().default([]),
});

export const supportMessageSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 characters)").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  subject: z.string().trim().min(2, "Enter a subject (at least 2 characters)").max(150),
  message: z.string().trim().min(2, "Enter your feedback message (at least 2 characters)").max(2000),
});
