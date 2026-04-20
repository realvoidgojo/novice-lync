import { prisma } from './src/lib/prisma.js';

async function testUpdate() {
  try {
    const project = await prisma.project.findFirst();
    if (!project) {
      console.log("No project found to test.");
      return;
    }
    
    console.log("Testing update for project:", project.id);
    
    // Attempt to update with new fields
    const updated = await prisma.project.update({
      where: { id: project.id },
      data: {
        website: "https://test.com",
        documentation: "https://supabase.url/test.pdf"
      }
    });
    
    console.log("Update successful:", updated.id);
  } catch (error) {
    console.error("Update failed with error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

testUpdate();
