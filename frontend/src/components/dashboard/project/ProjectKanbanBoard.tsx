
import { 
  DragDropContext, 
  Droppable, 
  Draggable, 
  DropResult 
} from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Plus, Edit, Trash2 } from "lucide-react";
import { TaskType, CreateTaskDialog } from "./CreateTaskDialog";

interface ProjectKanbanBoardProps {
  tasks: TaskType[];
  onTaskUpdate: (task: TaskType) => void;
  onTaskDelete: (taskId: string) => void;
  teamMembers: any[];
  isReadOnly?: boolean;
}

const COLUMNS = [
  { id: "To Do", title: "To Do" },
  { id: "In Progress", title: "In Progress" },
  { id: "Review", title: "Review" },
  { id: "Done", title: "Done" }
];

const ProjectKanbanBoard = ({ tasks, onTaskUpdate, onTaskDelete, teamMembers, isReadOnly }: ProjectKanbanBoardProps) => {
  const onDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const task = tasks.find((t) => t.id === draggableId);
    if (task) {
      const updatedTask = { ...task, status: destination.droppableId };
      onTaskUpdate(updatedTask);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High": return "border-red-500 text-red-500 bg-red-50 dark:bg-red-950/20";
      case "Medium": return "border-amber-500 text-amber-500 bg-amber-50 dark:bg-amber-950/20";
      case "Low": return "border-blue-500 text-blue-500 bg-blue-50 dark:bg-blue-950/20";
      default: return "";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Done": return "bg-green-500";
      case "In Progress": return "bg-blue-500";
      case "Review": return "bg-purple-500";
      case "To Do": return "bg-gray-400";
      default: return "bg-blue-500";
    }
  };

  return (
    <DragDropContext onDragEnd={isReadOnly ? () => {} : onDragEnd}>
      <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 pb-20 overflow-x-auto snap-x snap-mandatory styled-scrollbar">
        {COLUMNS.map((column) => (
          <div key={column.id} className="flex flex-col min-w-[300px] md:min-w-0 snap-center">
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2">
                <div className={`h-2.5 w-2.5 rounded-full ${getStatusColor(column.id)}`} />
                <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
                  {column.title}
                </h3>
                <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                  {tasks.filter(t => t.status === column.id).length}
                </span>
              </div>
            </div>

            <Droppable droppableId={column.id}>
              {(provided, snapshot) => (
                <div
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className={`flex-1 min-h-[500px] rounded-xl transition-colors duration-200 p-2 border-2 border-transparent ${
                    snapshot.isDraggingOver ? "bg-muted/50 border-dashed border-muted" : "bg-muted/20"
                  }`}
                >
                  {tasks
                    .filter((task) => task.status === column.id)
                    .map((task, index) => (
                      <Draggable key={task.id} draggableId={task.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...(isReadOnly ? {} : provided.dragHandleProps)}
                            className={`mb-3 group transform transition-all duration-200 ${
                              (snapshot.isDragging && !isReadOnly) ? "rotate-2 scale-105" : ""
                            } ${isReadOnly ? "cursor-default" : ""}`}
                          >
                            <Card className={`shadow-sm border-none bg-card hover:ring-2 hover:ring-primary/20 transition-all ${isReadOnly ? "" : "cursor-grab active:cursor-grabbing"}`}>
                              <CardContent className="p-4">
                                <div className="flex flex-col gap-3">
                                  <div className="flex justify-between items-start gap-2">
                                    <h4 className="font-medium text-sm leading-snug line-clamp-2">
                                      {task.name}
                                    </h4>
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                                      {!isReadOnly && (
                                        <CreateTaskDialog 
                                          onTaskSave={onTaskUpdate} 
                                          initialData={task} 
                                          teamMembers={teamMembers}
                                        >
                                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                                            <Edit className="h-3.5 w-3.5" />
                                          </Button>
                                        </CreateTaskDialog>
                                      )}
                                      {!isReadOnly && (
                                        <Button 
                                          variant="ghost" 
                                          size="icon" 
                                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                          onClick={() => onTaskDelete(task.id)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between mt-1">
                                    <Badge variant="outline" className={`text-[10px] h-5 px-2 ${getPriorityColor(task.priority)}`}>
                                      {task.priority}
                                    </Badge>
                                    
                                    <div className="flex items-center gap-2">
                                      {task.assignee !== "Unassigned" && (
                                        <Avatar className="h-6 w-6 border-2 border-background">
                                          <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                            {(task.assignee || "U").split(' ').map(n => n[0]).join('').toUpperCase()}
                                          </AvatarFallback>
                                        </Avatar>
                                      )}
                                      <span className="text-[11px] text-muted-foreground font-medium">
                                        {task.assignee === "Unassigned" ? "Needs Owner" : task.assignee}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </div>
                        )}
                      </Draggable>
                    ))}
                  {provided.placeholder}
                  
                  {column.id === "To Do" && !isReadOnly && (
                    <CreateTaskDialog onTaskSave={onTaskUpdate} teamMembers={teamMembers}>
                      <Button variant="ghost" className="w-full mt-2 border-dashed border-2 h-16 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5">
                        <Plus className="h-4 w-4 mr-2" />
                        Add New Task
                      </Button>
                    </CreateTaskDialog>
                  )}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
};

export default ProjectKanbanBoard;
