import { createClient } from '@supabase/supabase-js';

// Setup your Supabase client properly from UI env variables (Vite uses VITE_ prefix)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const BASE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Enhanced fetch wrapper that automatically attaches the
 * Supabase Auth JWT token to requests going to the Express backend.
 */
export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  // Get current active session natively from Supabase
  const { data: { session }, error } = await supabase.auth.getSession();
  
  if (error) {
     console.error('API Error: Could not get supabase session:', error);
  }

  const token = session?.access_token;
  
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${BASE_API_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    // Optionally parse server errors consistently
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

// Example usage to be exported
export const matchProjectsApi = async (skills: string[], query?: string) => {
  return fetchWithAuth('/match/projects', {
    method: 'POST',
    body: JSON.stringify({ skills, query }),
  });
};
