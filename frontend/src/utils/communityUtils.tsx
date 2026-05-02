
import { 
  Globe, 
  Twitter, 
  Linkedin, 
  Github, 
  Slack, 
  MessageCircle, 
  Instagram, 
  Facebook, 
  Youtube,
  Link as LinkIcon
} from "lucide-react";

/**
 * Returns a high-resolution favicon URL for a given website.
 */
export const getFaviconUrl = (websiteUrl: string | null | undefined): string => {
  const fallback = "https://ui-avatars.com/api/?name=Community&background=0f172a&color=3b82f6";
  
  if (!websiteUrl || websiteUrl.trim() === "") return fallback;
  
  try {
    const url = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`);
    const hostname = url.hostname;
    
    if (hostname === 'localhost' || hostname.includes('127.0.0.1')) return fallback;
    
    // Using Google's favicon service for 128px high-res icons
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
  } catch (e) {
    return fallback;
  }
};

/**
 * Maps an array of social links to their respective Lucide icons.
 */
export const parseSocialIcons = (links: string[] | null | undefined) => {
  if (!links || !Array.isArray(links)) return [];

  return links.map(link => {
    const url = link.toLowerCase();
    
    if (url.includes('twitter.com') || url.includes('x.com')) {
      return { icon: <Twitter className="w-4 h-4" />, url: link, label: 'Twitter' };
    }
    if (url.includes('linkedin.com')) {
      return { icon: <Linkedin className="w-4 h-4" />, url: link, label: 'LinkedIn' };
    }
    if (url.includes('github.com')) {
      return { icon: <Github className="w-4 h-4" />, url: link, label: 'GitHub' };
    }
    if (url.includes('slack.com')) {
      return { icon: <Slack className="w-4 h-4" />, url: link, label: 'Slack' };
    }
    if (url.includes('discord.gg') || url.includes('discord.com')) {
      return { icon: <MessageCircle className="w-4 h-4" />, url: link, label: 'Discord' };
    }
    if (url.includes('instagram.com')) {
      return { icon: <Instagram className="w-4 h-4" />, url: link, label: 'Instagram' };
    }
    if (url.includes('facebook.com')) {
      return { icon: <Facebook className="w-4 h-4" />, url: link, label: 'Facebook' };
    }
    if (url.includes('youtube.com')) {
      return { icon: <Youtube className="w-4 h-4" />, url: link, label: 'YouTube' };
    }
    // Default fallback icon
    return { icon: <Globe className="w-4 h-4" />, url: link, label: 'Website' };
  });
};

/**
 * Returns a Lucide icon based on the URL provided.
 */
export const getSocialIcon = (url: string) => {
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
    return <Twitter className="w-4 h-4" />;
  }
  if (lowerUrl.includes('linkedin.com')) {
    return <Linkedin className="w-4 h-4" />;
  }
  if (lowerUrl.includes('github.com')) {
    return <Github className="w-4 h-4" />;
  }
  if (lowerUrl.includes('slack.com')) {
    return <Slack className="w-4 h-4" />;
  }
  if (lowerUrl.includes('discord.gg') || lowerUrl.includes('discord.com')) {
    return <MessageCircle className="w-4 h-4" />;
  }
  if (lowerUrl.includes('instagram.com')) {
    return <Instagram className="w-4 h-4" />;
  }
  if (lowerUrl.includes('facebook.com')) {
    return <Facebook className="w-4 h-4" />;
  }
  if (lowerUrl.includes('youtube.com')) {
    return <Youtube className="w-4 h-4" />;
  }
  if (lowerUrl.includes('whatsapp.com')) {
    return <MessageCircle className="w-4 h-4" />;
  }
  
  return <LinkIcon className="w-4 h-4" />;
};
