
export const calculateProjectProgress = (milestones: any[]) => {
  if (!milestones || milestones.length === 0) return 0;

  const totalSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.length || 0), 0);
  const completedSubTasks = milestones.reduce((sum, m) => sum + (m.subTasks?.filter((s: any) => s.isCompleted).length || 0), 0);

  if (totalSubTasks > 0) {
    return Math.round((completedSubTasks / totalSubTasks) * 100);
  }

  const completedMilestones = milestones.filter((m: any) => m.isCompleted).length;
  return Math.round((completedMilestones / milestones.length) * 100);
};
