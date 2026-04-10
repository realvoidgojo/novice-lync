
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  MoreHorizontal, 
  Image as ImageIcon,
  Bookmark,
  Flag,
  ThumbsUp,
  ThumbsDown,
  Eye
} from "lucide-react";
import { Post } from "../communityTypes";
import { toast } from "sonner";

interface PostCardProps {
  post: Post;
}

const PostCard = ({ post }: PostCardProps) => {
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const [isContentExpanded, setIsContentExpanded] = useState(false);
  
  const handleLike = () => {
    if (liked) {
      setLikeCount(prev => prev - 1);
    } else {
      setLikeCount(prev => prev + 1);
    }
    setLiked(!liked);
  };
  
  const handleBookmark = () => {
    setBookmarked(!bookmarked);
    toast.success(bookmarked ? "Post removed from bookmarks" : "Post saved to bookmarks");
  };
  
  const handleShare = () => {
    // In a real app, this would open a share dialog
    toast.success("Post link copied to clipboard!");
  };
  
  const handleExpandImage = (imageSrc: string) => {
    setExpandedImage(imageSrc);
  };

  // Format the date to a more readable format
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };
  
  const shouldTruncateContent = post.content.length > 200 && !isContentExpanded;
  const truncatedContent = shouldTruncateContent 
    ? `${post.content.substring(0, 200)}...` 
    : post.content;

  return (
    <Card className="overflow-hidden hover:shadow-md transition-all border animate-fade-in">
      <CardContent className="p-6">
        <div className="flex items-start gap-3">
          <div className="hidden sm:block">
            <Avatar className="h-10 w-10 rounded-full bg-primary/10 overflow-hidden flex-shrink-0">
              {post.authorAvatar ? (
                <AvatarImage 
                  src={post.authorAvatar} 
                  alt={post.authorName}
                />
              ) : (
                <AvatarFallback className="text-sm font-medium text-primary">
                  {post.authorName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>
          </div>
          
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium line-clamp-1 text-lg">{post.title}</h3>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                  <Avatar className="h-5 w-5 mr-1 sm:hidden">
                    {post.authorAvatar ? (
                      <AvatarImage src={post.authorAvatar} alt={post.authorName} />
                    ) : (
                      <AvatarFallback>{post.authorName.substring(0, 2).toUpperCase()}</AvatarFallback>
                    )}
                  </Avatar>
                  <span>{post.authorName}</span>
                  <span>•</span>
                  <span>{formatDate(post.createdAt)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:flex items-center gap-1">
                    <Eye size={14} />
                    {Math.floor(Math.random() * 1000) + 100} views
                  </span>
                </div>
              </div>
              
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal size={16} />
              </Button>
            </div>
            
            <div className="mt-3">
              <p className="text-muted-foreground">{truncatedContent}</p>
              
              {shouldTruncateContent && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="mt-1 h-auto p-0 text-primary" 
                  onClick={() => setIsContentExpanded(true)}
                >
                  Read more
                </Button>
              )}
              
              {post.images && post.images.length > 0 && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {post.images.map((image, index) => (
                    <div 
                      key={index} 
                      className="relative rounded-md overflow-hidden h-40 bg-muted cursor-pointer group"
                      onClick={() => handleExpandImage(image)}
                    >
                      <img 
                        src={image} 
                        alt={`Post image ${index + 1}`}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <ImageIcon size={24} className="text-white drop-shadow-md" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {expandedImage && (
                <div 
                  className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" 
                  onClick={() => setExpandedImage(null)}
                >
                  <div className="max-w-4xl max-h-[90vh] relative">
                    <img 
                      src={expandedImage} 
                      alt="Expanded post image" 
                      className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
                    />
                    <Button 
                      className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 h-8 w-8 rounded-full p-0" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedImage(null);
                      }}
                    >
                      ✕
                    </Button>
                  </div>
                </div>
              )}
              
              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {post.tags.map(tag => (
                    <span key={tag} className="text-xs bg-secondary/10 text-secondary-foreground px-2 py-0.5 rounded-full hover:bg-secondary/20 cursor-pointer transition-colors">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="flex items-center gap-2 sm:gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`flex items-center gap-1 ${liked ? 'text-rose-500 hover:text-rose-600 hover:bg-rose-50/10' : ''}`}
                    onClick={handleLike}
                  >
                    <Heart size={16} className={liked ? 'fill-rose-500' : ''} />
                    <span>{likeCount}</span>
                  </Button>
                  
                  <Button variant="ghost" size="sm" className="flex items-center gap-1">
                    <MessageSquare size={16} />
                    <span>{post.comments}</span>
                  </Button>
                  
                  <div className="hidden sm:flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="flex items-center gap-1">
                      <ThumbsUp size={16} />
                      <span>{Math.floor(Math.random() * 50)}</span>
                    </Button>
                    
                    <Button variant="ghost" size="sm" className="flex items-center gap-1">
                      <ThumbsDown size={16} />
                      <span>{Math.floor(Math.random() * 20)}</span>
                    </Button>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`hidden sm:flex items-center gap-1 ${bookmarked ? 'text-primary' : ''}`}
                    onClick={handleBookmark}
                  >
                    <Bookmark size={16} className={bookmarked ? 'fill-primary' : ''} />
                    <span className="sr-only">Bookmark</span>
                  </Button>
                  
                  <Button variant="ghost" size="sm" onClick={handleShare} className="flex items-center gap-1">
                    <Share2 size={16} />
                    <span className="sr-only sm:not-sr-only">Share</span>
                  </Button>
                  
                  <Button variant="ghost" size="sm" className="hidden sm:flex items-center gap-1">
                    <Flag size={16} />
                    <span className="sr-only">Report</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PostCard;
