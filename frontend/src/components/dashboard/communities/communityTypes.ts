
export interface Community {
  id: string;
  name: string;
  domain: string;
  description: string;
  banner: string;
  topics: string[];
  memberCount: number;
  postCount: number;
  isJoined: boolean;
  type: 'GLOBAL' | 'LOCAL';
  status?: 'PENDING' | 'APPROVED' | 'REJECTED';
  location?: string[];
  websiteUrl?: string;
  socialLinks?: {
    twitter?: string;
    discord?: string;
    whatsapp?: string;
    instagram?: string;
    linkedin?: string;
  };
  createdAt?: string;
  owner?: string;
  rules?: string[];
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  communityId: string;
  createdAt: string;
  likes: number;
  comments: number;
  tags: string[];
  images?: string[];
  isLiked?: boolean;
  isBookmarked?: boolean;
  votes?: {
    upvotes: number;
    downvotes: number;
  };
  commentList?: Comment[];
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
  likes: number;
  isLiked?: boolean;
  replies?: Comment[];
}

export interface Member {
  id: string;
  name: string;
  avatar?: string;
  role: 'admin' | 'moderator' | 'member';
  joinDate: string;
  postCount: number;
  status: 'online' | 'offline' | 'away';
}

export interface Tag {
  name: string;
  count: number;
  trending?: boolean;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  type: 'virtual' | 'in-person' | 'hybrid';
  attendees: number;
  communityId: string;
}
