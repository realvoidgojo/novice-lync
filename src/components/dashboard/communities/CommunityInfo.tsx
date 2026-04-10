
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Community } from "./communityTypes";

interface CommunityInfoProps {
  community: Community;
}

const CommunityInfo = ({ community }: CommunityInfoProps) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>About {community.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{community.description}</p>
          
          <div className="mt-6">
            <h3 className="text-lg font-medium mb-2">Community Rules</h3>
            <ul className="space-y-3">
              <li className="flex gap-2">
                <span className="font-medium">1.</span>
                <p className="text-muted-foreground">Be respectful and constructive in all interactions.</p>
              </li>
              <li className="flex gap-2">
                <span className="font-medium">2.</span>
                <p className="text-muted-foreground">Posts should be relevant to the community topics.</p>
              </li>
              <li className="flex gap-2">
                <span className="font-medium">3.</span>
                <p className="text-muted-foreground">No spam, advertising, or self-promotion.</p>
              </li>
              <li className="flex gap-2">
                <span className="font-medium">4.</span>
                <p className="text-muted-foreground">Credit sources and respect intellectual property.</p>
              </li>
              <li className="flex gap-2">
                <span className="font-medium">5.</span>
                <p className="text-muted-foreground">Protect personal information and privacy.</p>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
      
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Topics</CardTitle>
            <CardDescription>Related fields of interest</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {community.topics.map(topic => (
                <span key={topic} className="text-sm bg-muted px-3 py-1 rounded-full">
                  {topic}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Stats</CardTitle>
            <CardDescription>Community activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Members</p>
                <p className="text-2xl font-semibold">{community.memberCount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Posts</p>
                <p className="text-2xl font-semibold">{community.postCount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-lg font-medium">March 2024</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CommunityInfo;
