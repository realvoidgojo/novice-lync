import 'dotenv/config';
import { getGithubApp } from '../src/services/github.service.js';

async function diagnose() {
  console.log('--- GITHUB DIAGNOSTIC ---');
  console.log('GITHUB_APP_ID:', process.env.GITHUB_APP_ID ? 'PRESENT' : 'MISSING');
  console.log('GITHUB_PRIVATE_KEY:', process.env.GITHUB_PRIVATE_KEY ? 'PRESENT' : 'MISSING');
  
  try {
    const app = getGithubApp();
    console.log('App initialized successfully.');
    
    // Test the Octokit instance creation (this usually reveals key formatting errors)
    // We'll use a dummy installation ID just to test initialization
    try {
      await app.getInstallationOctokit(12345);
      console.log('Octokit installation creation logic passed.');
    } catch (err: any) {
      if (err.message.includes('installation_id')) {
        console.log('Successfully reached Octokit (Error 404 is expected for dummy ID)');
      } else {
        console.error('FAILED to initialize Octokit:', err.message);
      }
    }
  } catch (err: any) {
    console.error('CRITICAL: App initialization failed:', err.message);
    if (err.stack) console.error(err.stack);
  }
}

diagnose();
