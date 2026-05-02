/**
 * Validates a URL against Google Safe Browsing API to detect malicious, phishing, or malware links.
 * 
 * @param url The URL to validate
 * @returns Promise<boolean> True if safe or if validation service is unavailable, false if malicious
 */
export async function isUrlSafe(url: string): Promise<boolean> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_KEY;
  
  // Fail-safe: If no API key is configured, log a warning and allow the URL
  if (!apiKey) {
    console.warn('[Security] GOOGLE_SAFE_BROWSING_KEY is not configured. Skipping URL threat validation.');
    return true;
  }

  try {
    const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`;

    const payload = {
      client: {
        clientId: "novice-lync",
        clientVersion: "1.0.0"
      },
      threatInfo: {
        threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
        platformTypes: ["ANY_PLATFORM"],
        threatEntryTypes: ["URL"],
        threatEntries: [{ url }]
      }
    };

    console.log(`[Security] Checking URL safety: ${url}`);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Google Safe Browsing API responded with status ${response.status}`);
    }

    const data = await response.json() as any;
    
    // If data.matches exists, the URL is malicious
    if (data.matches && data.matches.length > 0) {
      console.error(`[Security Warning] Malicious URL detected: ${url}`);
      return false; // URL is unsafe
    }
    
    console.log(`[Security] URL is safe: ${url}`);
    return true; // URL is safe
  } catch (error) {
    console.error("[Security] Error validating URL with Google Safe Browsing:", error);
    // Fallback to true (allow) to avoid blocking users if the external service is down
    return true; 
  }
}
