import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface TaskType {
  id: string;
  name: string;
  assignee: string;
  status: string;
  priority: string;
}

interface CreateTaskDialogProps {
  onTaskSave: (task: TaskType) => void;
  initialData?: TaskType;
  teamMembers: any[];
  children?: React.ReactNode;
}

export function CreateTaskDialog({ onTaskSave, initialData, teamMembers, children }: CreateTaskDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(initialData?.name || "");
  const [assignee, setAssignee] = useState(initialData?.assignee || "Unassigned");
  const [status, setStatus] = useState(initialData?.status || "To Do");
  const [priority, setPriority] = useState(initialData?.priority || "Medium");

  useEffect(() => {
    if (open && initialData) {
      setName(initialData.name);
      setAssignee(initialData.assignee);
      setStatus(initialData.status);
      setPriority(initialData.priority);
    } else if (open && !initialData) {
      setName("");
      setAssignee("Unassigned");
      setStatus("To Do");
      setPriority("Medium");
    }
  }, [open, initialData]);

  const handleSave = () => {
    if (!name.trim()) return;
    
    const task: TaskType = {
      id: initialData?.id || Date.now().toString(),
      name,
      assignee,
      status,
      priority
    };
    
    onTaskSave(task);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || <Button><Plus className="h-4 w-4 mr-2" /> Create Task</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto bg-background/95 border-border shadow-lg">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Task" : "Create New Task"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Task Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Design Landing Page" className="h-12" />
          </div>
          
          <div className="grid gap-2">
            <Label>Assignee</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger>
                <SelectValue placeholder="Select Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Unassigned">Unassigned</SelectItem>
                {teamMembers.map(m => (
                  <SelectItem key={m.id || m.name} value={m.name}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="To Do">To Do</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Review">Review</SelectItem>
                <SelectItem value="Done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger>
                <SelectValue placeholder="Select Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Low">Low</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="High">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={!name.trim()}>Save Task</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
