
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Search, Filter, Sparkles, Clock, TrendingUp, MessageSquare, Settings } from "lucide-react";
import PostCard from "./PostCard";
import { Button } from "@/components/ui/button";
import { dummyPosts } from "./postData";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";

interface PostListProps {
  communityId: string;
}

type FilterType = 'recent' | 'popular' | 'discussed' | 'oldest';

const PostList = ({ communityId }: PostListProps) => {
  const [filter, setFilter] = useState<FilterType>('recent');
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 5;

  // Filter posts by community and search query
  const filteredPosts = dummyPosts
    .filter(post => post.communityId === communityId)
    .filter(post => 
      (post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
       post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
       post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
      && (selectedTag ? post.tags.includes(selectedTag) : true)
    );

  // Sort posts based on filter
  const sortedPosts = [...filteredPosts].sort((a, b) => {
    switch (filter) {
      case 'popular':
        return b.likes - a.likes;
      case 'discussed':
        return b.comments - a.comments;
      case 'oldest':
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case 'recent':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  // Get unique tags from all posts
  const allTags = [...new Set(
    dummyPosts
      .filter(post => post.communityId === communityId)
      .flatMap(post => post.tags)
  )];
  
  // Pagination logic
  const indexOfLastPost = currentPage * postsPerPage;
  const indexOfFirstPost = indexOfLastPost - postsPerPage;
  const currentPosts = sortedPosts.slice(indexOfFirstPost, indexOfLastPost);
  const totalPages = Math.ceil(sortedPosts.length / postsPerPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  useEffect(() => {
    // Reset to first page when filter or search changes
    setCurrentPage(1);
  }, [filter, searchQuery, selectedTag]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search posts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background/50"
          />
        </div>
        
        <div className="flex gap-2 items-center overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
          <Button
            variant={filter === 'recent' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('recent')}
            className="flex items-center gap-1 whitespace-nowrap"
          >
            <Clock size={14} />
            <span>Recent</span>
          </Button>
          <Button
            variant={filter === 'popular' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('popular')}
            className="flex items-center gap-1 whitespace-nowrap"
          >
            <TrendingUp size={14} />
            <span>Popular</span>
          </Button>
          <Button
            variant={filter === 'discussed' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('discussed')}
            className="flex items-center gap-1 whitespace-nowrap"
          >
            <MessageSquare size={14} />
            <span>Most Discussed</span>
          </Button>
          <Button
            variant={filter === 'oldest' ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter('oldest')}
            className="flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles size={14} />
            <span>Oldest</span>
          </Button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2 pb-2">
        {allTags.slice(0, 10).map(tag => (
          <Button
            key={tag}
            variant={selectedTag === tag ? "default" : "outline"}
            size="sm"
            className="text-xs rounded-full h-7 px-3"
            onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
          >
            #{tag}
          </Button>
        ))}
        {allTags.length > 10 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs rounded-full h-7 px-3"
          >
            +{allTags.length - 10} more
          </Button>
        )}
      </div>
      
      {currentPosts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="h-12 w-12 bg-muted rounded-full flex items-center justify-center mb-4">
            <Search className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">No posts found</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            Try adjusting your search or filters, or be the first to create a post about this topic!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {currentPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          
          {totalPages > 1 && (
            <Pagination className="mt-8">
              <PaginationContent>
                {currentPage > 1 && (
                  <PaginationItem>
                    <PaginationPrevious 
                      href="#" 
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage - 1);
                      }} 
                    />
                  </PaginationItem>
                )}
                
                {Array.from({ length: Math.min(5, totalPages) }).map((_, index) => {
                  let pageNum;
                  
                  // Calculate which page numbers to show
                  if (totalPages <= 5) {
                    pageNum = index + 1;
                  } else if (currentPage <= 3) {
                    pageNum = index + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + index;
                  } else {
                    pageNum = currentPage - 2 + index;
                  }
                  
                  return (
                    <PaginationItem key={index}>
                      <PaginationLink 
                        href="#" 
                        isActive={pageNum === currentPage}
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(pageNum);
                        }}
                      >
                        {pageNum}
                      </PaginationLink>
                    </PaginationItem>
                  );
                })}
                
                {currentPage < totalPages && (
                  <PaginationItem>
                    <PaginationNext 
                      href="#" 
                      onClick={(e) => {
                        e.preventDefault();
                        handlePageChange(currentPage + 1);
                      }} 
                    />
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          )}
        </div>
      )}
    </div>
  );
};

export default PostList;
