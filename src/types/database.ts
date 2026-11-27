export type UserRole = "student" | "contributor" | "admin";

export type ResourceGroupType =
  | "notes"
  | "pyq"
  | "assignments"
  | "practicals"
  | "syllabus"
  | "books";

export type ResourceStatus = "pending" | "approved" | "rejected";

export interface Role {
  id: string;
  name: UserRole;
  description: string | null;
  permissions: string[];
  created_at: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  short_name: string;
  description: string | null;
  icon: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface AcademicYear {
  id: string;
  year_number: number;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface Semester {
  id: string;
  academic_year_id: string;
  semester_number: number;
  name: string;
  term_type: "odd" | "even";
  is_active: boolean;
}

export interface Unit {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
  topics: string[];
  description: string | null;
  lecture_hours: number | null;
}

export interface Subject {
  id: string;
  branch_id: string;
  semester_id: string;
  code: string;
  name: string;
  short_name: string | null;
  credits: number;
  university: string;
  description: string | null;
  syllabus_pdf_url: string | null;
  is_elective: boolean;
  is_active: boolean;
  units?: Unit[];
  branch?: Branch;
  semester?: Semester;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  college_name: string | null;
  university: string | null;
  state: string | null;
  branch_id: string | null;
  academic_year_id: string | null;
  semester_id: string | null;
  enrollment_number: string | null;
  bio: string | null;
  onboarding_completed?: boolean;
  referral_code?: string | null;
  referred_by?: string | null;
  points?: number;
  weekly_goal_target?: number;
  is_active: boolean;
  auth_provider?: "email" | "google" | string;
  email_verified?: boolean;
  last_login_at?: string | null;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
  branch?: Branch | null;
  academic_year?: AcademicYear | null;
  semester?: Semester | null;
}

export interface UserStreak {
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
  weekly_completed_count: number;
  week_start_date: string | null;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  badge_slug: string;
  badge_name: string;
  badge_description: string | null;
  icon: string | null;
  awarded_at: string;
}

export interface UserActivityItem {
  id: string;
  user_id: string;
  activity_type: string;
  title: string;
  points_earned: number;
  created_at: string;
}

export interface ReferralItem {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  referral_code_used: string;
  status: string;
  points_awarded: number;
  created_at: string;
  referred_user?: Pick<Profile, "id" | "full_name" | "college_name" | "created_at">;
}

export interface CommunityGroup {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  group_type: "general" | "branch" | "semester" | "subject";
}

export interface CommunityPost {
  id: string;
  user_id: string;
  group_id: string | null;
  subject_id: string | null;
  branch_id: string | null;
  semester_id: string | null;
  post_type: "question" | "discussion" | "resource_share";
  title: string;
  content: string;
  shared_resource_id: string | null;
  likes_count: number;
  comments_count: number;
  is_resolved: boolean;
  created_at: string;
  author?: Pick<Profile, "id" | "full_name" | "avatar_url" | "role" | "points">;
  group?: CommunityGroup | null;
  subject?: Pick<Subject, "id" | "code" | "name"> | null;
  shared_resource?: Pick<ResourceItem, "id" | "title" | "resource_type"> | null;
}

export interface CommunityComment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  likes_count: number;
  is_accepted_answer: boolean;
  created_at: string;
  author?: Pick<Profile, "id" | "full_name" | "avatar_url" | "role" | "points">;
}

export interface ResourceCategory {
  id: string;
  slug: string;
  name: string;
  group_type: ResourceGroupType;
  description: string | null;
  icon: string | null;
  display_order: number;
}

export interface ResourceItem {
  id: string;
  title: string;
  description: string | null;
  category_id: string;
  resource_type: string;
  branch_id: string;
  academic_year_id: string;
  semester_id: string;
  subject_id: string;
  unit_id: string | null;
  uploaded_by: string | null;
  file_path: string;
  file_url: string | null;
  file_name: string;
  file_size_bytes: number;
  mime_type: string;
  university: string | null;
  exam_year: number | null;
  exam_session: "odd" | "even" | null;
  exam_type: "mid-sem" | "end-sem" | "internal" | "practical" | null;
  topics: string[];
  tags: string[];
  status: ResourceStatus;
  rejection_reason: string | null;
  download_count: number;
  view_count: number;
  avg_rating: number;
  rating_count: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  category?: ResourceCategory | null;
  branch?: Branch | null;
  semester?: Semester | null;
  subject?: Subject | null;
  unit?: Unit | null;
  uploader?: Pick<Profile, "id" | "full_name" | "avatar_url" | "role"> | null;
}

export interface BookmarkItem {
  id: string;
  user_id: string;
  resource_id: string;
  collection_id: string | null;
  collection_name: string;
  notes_memo: string | null;
  created_at: string;
  resource?: ResourceItem;
}

export interface BookmarkCollection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "new_note" | "new_pyq" | "approval" | "announcement" | "system";
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: "info" | "important" | "urgent";
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface ContributorApplication {
  id: string;
  user_id: string;
  branch_id: string | null;
  semester_id: string | null;
  college_name: string | null;
  motivation: string;
  sample_work_url: string | null;
  status: "pending" | "approved" | "rejected";
  reviewer_notes: string | null;
  created_at: string;
  applicant?: Pick<Profile, "id" | "full_name" | "email" | "college_name">;
}

export interface ReportItem {
  id: string;
  user_id: string | null;
  resource_id: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
  resource?: Pick<ResourceItem, "id" | "title" | "file_name">;
  reporter?: Pick<Profile, "id" | "full_name" | "email">;
}

export interface AIConversation {
  id: string;
  user_id: string;
  title: string;
  mode: "assistant" | "exam_prep";
  branch_id: string | null;
  semester_id: string | null;
  subject_id: string | null;
  weak_topics: string[];
  created_at: string;
  updated_at: string;
}

export interface AIMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}
