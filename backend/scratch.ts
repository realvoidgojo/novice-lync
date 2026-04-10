import 'dotenv/config';
import { App } from '@octokit/app';
import { prisma } from './src/lib/prisma.js';

async function main() {
  try {
    const rawPrivateKey = process.env.GITHUB_PRIVATE_KEY || '';
    let privateKey = rawPrivateKey;
    if (rawPrivateKey && !rawPrivateKey.includes('\n')) {
      privateKey = rawPrivateKey.replace(/\\n/g, '\n');
    }

    const app = new App({
      appId: process.env.GITHUB_APP_ID as string,
      privateKey: privateKey,
    });

    const installations = await app.octokit.request("GET /app/installations");
    console.log(`Found ${installations.data.length} installations`);

    if (installations.data.length > 0) {
      const installationId = installations.data[0].id.toString();
      console.log(`First installation ID: ${installationId}`);
      
      const user = await prisma.user.findFirst();
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { githubInstallationId: installationId }
        });
        console.log(`Successfully hardcoded installation ID ${installationId} to user ${user.email}`);
      } else {
        console.log('No users found in database to assign installation to!');
      }
    }
  } catch (err) {
    console.error(err);
  }
}

main();
