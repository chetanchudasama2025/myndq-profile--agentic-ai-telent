import { projectId, publicAnonKey } from './info';

const supabaseUrl = `https://${projectId}.supabase.co`;

// Helper function to make requests to our server
export const makeServerRequest = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`${supabaseUrl}/functions/v1/make-server-1237c7bc${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${publicAnonKey}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Server request failed: ${response.status} ${errorText}`);
  }

  return response.json();
};