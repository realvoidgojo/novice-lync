import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export interface SubMilestone {
  id: string;
  name: string;
  deadline: string;
  completed: boolean;
}

export interface MilestoneType {
  id: string;
  name: string;
  deadline: string;
  progress: number;
  completed: boolean;
  subMilestones?: SubMilestone[];
}

interface CreateMilestoneDialogProps {
  onMilestoneCreate: (milestone: MilestoneType) => void;
  children?: React.ReactNode;
}

export function CreateMilestoneDialog({ onMilestoneCreate, children }: CreateMilestoneDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [deadline, setDeadline] = useState("");
  const [subMilestones, setSubMilestones] = useState<SubMilestone[]>([]);

  const handleAddSubMilestone = () => {
    setSubMilestones([
      ...subMilestones,
      { id: Date.now().toString(), name: "", deadline: "", completed: false }
    ]);
  };

  const handleUpdateSubMilestone = (id: string, field: keyof SubMilestone, value: string) => {
    setSubMilestones(subMilestones.map(sm => sm.id === id ? { ...sm, [field]: value } : sm));
  };

  const handleRemoveSubMilestone = (id: string) => {
    setSubMilestones(subMilestones.filter(sm => sm.id !== id));
  };

  const handleSave = () => {
    if (!name || !deadline) return;
    
    const newMilestone: MilestoneType = {
      id: Date.now().toString(),
      name,
      deadline,
      progress: 0,
      completed: false,
      subMilestones
    };
    
    // Sub-milestones initial calculation could be handled outside, but for newly created ones progress is 0.
    if (subMilestones.length > 0 && subMilestones.every(sm => sm.completed)) {
        newMilestone.progress = 100;
        newMilestone.completed = true;
    }
    
    onMilestoneCreate(newMilestone);
    setOpen(false);
    setName("");
    setDeadline("");
    setSubMilestones([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || <Button><Plus className="h-4 w-4 mr-2" /> Create Milestone</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Create New Milestone</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Milestone Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Frontend MVP" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="deadline">Target End Date</Label>
            <Input id="deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
          </div>
          
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-semibold">Sub-Milestones (Optional)</Label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddSubMilestone}>
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </div>
            
            <div className="space-y-3 mt-3 max-h-[200px] overflow-y-auto pr-2">
              {subMilestones.map((sm, idx) => (
                <div key={sm.id} className="flex gap-2 items-start">
                  <div className="grid gap-1 flex-1">
                    <Input 
                      placeholder={`Sub-task ${idx + 1}`} 
                      value={sm.name} 
                      onChange={(e) => handleUpdateSubMilestone(sm.id, 'name', e.target.value)} 
                    />
                  </div>
                  <div className="grid gap-1 flex-[0.6]">
                    <Input 
                      type="date" 
                      value={sm.deadline} 
                      onChange={(e) => handleUpdateSubMilestone(sm.id, 'deadline', e.target.value)} 
                    />
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveSubMilestone(sm.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              {subMilestones.length === 0 && (
                <div className="text-xs text-muted-foreground italic">No sub-milestones added.</div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!name || !deadline}>Save Milestone</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
