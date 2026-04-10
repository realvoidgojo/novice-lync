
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
  issueDate: string;
  expiryDate?: string;
  domain: CertificationDomain;
  description: string;
  documentUrl: string;
  points: number;
  status: CertificationStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewNotes?: string;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  totalPoints: number;
  certifications: CertificationType[];
  profilePic?: string;
  college: string;
  degree: string;
  year: number;
  age: number;
};
