/**
 * Profile Service
 * Handles API calls for profile-related operations
 */

const API_BASE_URL = '/api';

export interface SharedProfileResponse {
  success: boolean;
  profile?: any;
  error?: string;
}

export interface ProfileData {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  isPublic: boolean;
  [key: string]: any;
}

/**
 * Fetch a shared profile by email
 * @param email - The email address of the profile to fetch
 * @returns Promise<SharedProfileResponse>
 */
export async function fetchSharedProfile(email: string): Promise<SharedProfileResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/profile/shared?email=${encodeURIComponent(email)}`);
    const data = await response.json();
    
    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Failed to fetch profile'
      };
    }
    
    return data;
  } catch (error) {
    console.error('Error fetching shared profile:', error);
    return {
      success: false,
      error: 'Network error while fetching profile'
    };
  }
}

/**
 * Save profile data
 * @param profileData - The profile data to save
 * @returns Promise<{success: boolean, profileId?: string, error?: string}>
 */
export async function saveProfile(profileData: any): Promise<{success: boolean, profileId?: string, error?: string}> {
  try {
    const response = await fetch(`${API_BASE_URL}/make-server-1237c7bc/save-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Failed to save profile'
      };
    }
    
    return {
      success: true,
      profileId: data.profileId
    };
  } catch (error) {
    console.error('Error saving profile:', error);
    return {
      success: false,
      error: 'Network error while saving profile'
    };
  }
}

/**
 * Get profile by ID
 * @param profileId - The profile ID to fetch
 * @returns Promise<{success: boolean, profile?: any, error?: string}>
 */
export async function getProfile(profileId: string): Promise<{success: boolean, profile?: any, error?: string}> {
  try {
    const response = await fetch(`${API_BASE_URL}/make-server-1237c7bc/profile/${profileId}`);
    const data = await response.json();
    
    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Failed to fetch profile'
      };
    }
    
    return {
      success: true,
      profile: data.profile
    };
  } catch (error) {
    console.error('Error fetching profile:', error);
    return {
      success: false,
      error: 'Network error while fetching profile'
    };
  }
}

/**
 * Update profile visibility (public/private)
 * @param profileId - The profile ID to update
 * @param isPublic - Whether the profile should be public
 * @returns Promise<{success: boolean, error?: string}>
 */
export async function updateProfileVisibility(profileId: string, isPublic: boolean): Promise<{success: boolean, error?: string}> {
  try {
    // First get the current profile data
    const getResponse = await getProfile(profileId);
    if (!getResponse.success || !getResponse.profile) {
      return {
        success: false,
        error: 'Failed to fetch current profile data'
      };
    }
    
    // Update the isPublic field
    const updatedProfile = {
      ...getResponse.profile,
      isPublic
    };
    
    // Save the updated profile
    const saveResponse = await saveProfile(updatedProfile);
    if (!saveResponse.success) {
      return {
        success: false,
        error: saveResponse.error || 'Failed to update profile visibility'
      };
    }
    
    return {
      success: true
    };
  } catch (error) {
    console.error('Error updating profile visibility:', error);
    return {
      success: false,
      error: 'Network error while updating profile visibility'
    };
  }
}
