
import { Community } from "./communityTypes";

export const communityTopics = [
  "Programming",
  "Data Science",
  "Web Development",
  "Machine Learning",
  "UI/UX Design",
  "Mobile Development",
  "Cloud Computing",
  "DevOps",
  "Cybersecurity",
  "Blockchain"
];

export const myCommunitiesData: Community[] = [
  {
    id: "c1",
    name: "JavaScript Masters",
    description: "Advanced JavaScript techniques, frameworks, and best practices for the modern web developer.",
    banner: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80",
    topics: ["Programming", "Web Development"],
    memberCount: 2456,
    postCount: 387,
    isJoined: true
  },
  {
    id: "c2",
    name: "UI/UX Universe",
    description: "Explore the latest trends, tools, and techniques in user interface and experience design.",
    banner: "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80",
    topics: ["UI/UX Design", "Web Development"],
    memberCount: 1823,
    postCount: 264,
    isJoined: true
  },
  {
    id: "c3",
    name: "Data Science Insights",
    description: "Share and discuss data analysis techniques, visualization tools, and machine learning applications.",
    banner: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
    topics: ["Data Science", "Machine Learning"],
    memberCount: 3102,
    postCount: 429,
    isJoined: true
  }
];

export const exploreCommunities: Community[] = [
  {
    id: "c4",
    name: "Cloud Architects",
    description: "Discussion forum for cloud infrastructure, serverless computing, and distributed systems design.",
    banner: "https://images.unsplash.com/photo-1511300636408-a63a89df3482?auto=format&fit=crop&w=800&q=80",
    topics: ["Cloud Computing", "DevOps"],
    memberCount: 1654,
    postCount: 218,
    isJoined: false
  },
  {
    id: "c5",
    name: "Mobile Dev Collective",
    description: "Community focused on iOS, Android, React Native, and cross-platform mobile application development.",
    banner: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=800&q=80",
    topics: ["Mobile Development", "Programming"],
    memberCount: 2130,
    postCount: 376,
    isJoined: false
  },
  {
    id: "c6",
    name: "Cybersecurity Guardians",
    description: "Share knowledge on network security, penetration testing, and ethical hacking techniques.",
    banner: "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80",
    topics: ["Cybersecurity", "DevOps"],
    memberCount: 1872,
    postCount: 295,
    isJoined: false
  },
  {
    id: "c7",
    name: "Blockchain Innovators",
    description: "Explore blockchain technologies, smart contracts, and decentralized applications development.",
    banner: "https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=800&q=80",
    topics: ["Blockchain", "Programming"],
    memberCount: 1205,
    postCount: 184,
    isJoined: false
  }
];

export const featuredCommunities: Community[] = [
  {
    id: "c8",
    name: "AI Frontiers",
    description: "Cutting-edge discussions on artificial intelligence, deep learning, and neural networks. Join us to explore the future of AI technology and its applications across various domains.",
    banner: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80",
    topics: ["Machine Learning", "Data Science"],
    memberCount: 4215,
    postCount: 572,
    isJoined: false
  },
  {
    id: "c9",
    name: "Full Stack Masterclass",
    description: "Comprehensive community for developers working across the entire stack. From frontend frameworks to backend architectures, databases, and deployment strategies.",
    banner: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=800&q=80",
    topics: ["Web Development", "Programming", "DevOps"],
    memberCount: 5198,
    postCount: 683,
    isJoined: false
  }
];
