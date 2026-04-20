
export type CertificationDomain = 
  | "Technology" 
  | "Business" 
  | "Science" 
  | "Arts" 
  | "Healthcare" 
  | "Engineering"
  | "Other";

export type CertificationStatus = 
  | "pending" 
  | "approved" 
  | "rejected";

export type CertificationType = {
  id: string;
  name: string;
  issuer: string;
  date: string; // Changed from issueDate to match backend/view
  expiryDate?: string;
  domain: CertificationDomain;
  description?: string;
  documentUrl?: string; // Optional for now
  points: number;
  status: CertificationStatus;
  submittedAt?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  credentialId?: string; // New field
  type: 'certification';
};

export type AchievementType = {
  id: string;
  eventName: string;
  organizationName: string;
  tags: string[];
  date: string;
  status: CertificationStatus;
  score: number;
  type: 'achievement';
};

export type Student = {
  id: string;
  name: string;
  email: string;
  totalPoints: number;
  certifications: CertificationType[];
  achievements: AchievementType[]; // New field
  profilePic?: string;
  college: string;
  degree: string;
  year: number;
  age: number;
};
