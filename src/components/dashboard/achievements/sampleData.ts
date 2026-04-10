
import { CertificationType, Student } from "./achievementTypes";

export const sampleCertifications: CertificationType[] = [
  {
    id: "cert-1",
    name: "Introduction to React",
    issuer: "Coursera",
    issueDate: "2023-01-15",
    domain: "Technology",
    description: "Comprehensive course covering React fundamentals, hooks, and state management",
    documentUrl: "/placeholder.svg",
    points: 50,
    status: "approved",
    submittedAt: "2023-01-20",
    reviewedAt: "2023-01-25"
  },
  {
    id: "cert-2",
    name: "Data Science Fundamentals",
    issuer: "DataCamp",
    issueDate: "2023-03-10",
    domain: "Science",
    description: "Foundations of data science including pandas, numpy, and basic machine learning",
    documentUrl: "/placeholder.svg",
    points: 75,
    status: "approved",
    submittedAt: "2023-03-15",
    reviewedAt: "2023-03-20"
  },
  {
    id: "cert-3",
    name: "UI/UX Design Principles",
    issuer: "Udemy",
    issueDate: "2023-05-05",
    domain: "Arts",
    description: "Design thinking, user research, wireframing, and prototyping",
    documentUrl: "/placeholder.svg",
    points: 60,
    status: "pending",
    submittedAt: "2023-05-10"
  }
];

export const currentStudentData: Student = {
  id: "student-1",
  name: "Alex Johnson",
  email: "alex.johnson@example.edu",
  totalPoints: 185,
  certifications: sampleCertifications,
  profilePic: "/placeholder.svg",
  college: "Tech University",
  degree: "Computer Science",
  year: 3,
  age: 21
};

export const sampleStudents: Student[] = [
  currentStudentData,
  {
    id: "student-2",
    name: "Jamie Smith",
    email: "jamie.smith@example.edu",
    totalPoints: 230,
    certifications: [
      {
        id: "cert-4",
        name: "Advanced Web Development",
        issuer: "Udacity",
        issueDate: "2023-02-20",
        domain: "Technology",
        description: "Advanced concepts in web development including backend technologies",
        documentUrl: "/placeholder.svg",
        points: 100,
        status: "approved",
        submittedAt: "2023-02-25",
        reviewedAt: "2023-03-01"
      },
      {
        id: "cert-5",
        name: "Digital Marketing",
        issuer: "Google",
        issueDate: "2023-04-15",
        domain: "Business",
        description: "Digital marketing strategies, SEO, and analytics",
        documentUrl: "/placeholder.svg",
        points: 70,
        status: "approved",
        submittedAt: "2023-04-20",
        reviewedAt: "2023-04-25"
      },
      {
        id: "cert-6",
        name: "Cloud Computing",
        issuer: "AWS",
        issueDate: "2023-06-10",
        domain: "Technology",
        description: "AWS cloud services and architecture",
        documentUrl: "/placeholder.svg",
        points: 80,
        status: "rejected",
        submittedAt: "2023-06-15",
        reviewedAt: "2023-06-20",
        reviewNotes: "Certificate appears to be expired. Please provide updated certification."
      }
    ],
    college: "Tech University",
    degree: "Information Systems",
    year: 4,
    age: 22
  }
];
