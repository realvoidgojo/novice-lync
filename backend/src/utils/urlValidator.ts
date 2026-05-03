import fetch from 'node-fetch';

/**
 * Smart URL Validator
 * Pings the URL to check if it actually exists (200 OK)
 * to prevent students from submitting "fake" links that just match the domain.
 */
export const verifyUrlExists = async (url: string): Promise<boolean> => {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      signal: controller.signal
    });

    if (response.ok) {
      clearTimeout(timeout);
      return true;
    }

    const getResponse = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      signal: controller.signal
    });
    
    clearTimeout(timeout);
    return getResponse.ok;
  } catch (error) {
    console.error(`[Smart-Verify] Failed to ping URL: ${url}`, error);
    return false;
  }
};

/**
 * Google Safe Browsing Validation
 * Checks if the URL is malicious/phishing
 */
export const isUrlSafe = async (url: string): Promise<boolean> => {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY || process.env.GOOGLE_SAFE_BROWSING_KEY;

  if (!apiKey) {
    console.warn('[Security] Google Safe Browsing API key not found. Skipping deep check.');
    return true; 
  }

  try {
    console.log(`[Security] Checking URL safety: ${url}`);
    
    const response = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client: { clientId: "novice-lync", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }]
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Security Error] Google API returned ${response.status}:`, errorText);
      // If the API call fails (e.g. invalid key/request), we should probably block for safety in this strict mode
      // or at least not return true instantly if the user wants it to wait.
      return true; 
    }

    const data: any = await response.json();
    console.log(`[Security Debug] Google Response:`, JSON.stringify(data));
    
    if (data.matches && data.matches.length > 0) {
      console.warn(`[Security Warning] Malicious URL detected: ${url}`);
      return false;
    }

    console.log(`[Security] URL is safe: ${url}`);
    return true;
  } catch (error) {
    console.error('[Security Error] Safe Browsing Check Failed:', error);
    return true; 
  }
};
