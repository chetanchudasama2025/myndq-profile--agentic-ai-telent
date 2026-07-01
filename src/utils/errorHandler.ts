import { toast } from 'sonner';

export interface ApiErrorResponse {
  error: string;
  message: string;
  details?: any;
}

/**
 * Handles API error responses and extracts meaningful error messages
 * @param response - The fetch response object
 * @param defaultMessage - Default error message if parsing fails
 * @returns Promise<string> - The error message to display
 */
export async function handleApiError(response: Response, defaultMessage: string = 'An error occurred'): Promise<string> {
  try {
    const errorData: ApiErrorResponse = await response.json();
    
    // Check if the response has the expected error structure
    if (errorData.error && errorData.message) {
      return errorData.message;
    }
    
    // Fallback to error field if message doesn't exist
    if (errorData.error) {
      return errorData.error;
    }
    
    // Fallback to default message
    return defaultMessage;
  } catch (parseError) {
    // If JSON parsing fails, try to get text response
    try {
      const textResponse = await response.text();
      return textResponse || defaultMessage;
    } catch {
      return defaultMessage;
    }
  }
}

/**
 * Handles API errors and shows toast notification
 * @param response - The fetch response object
 * @param defaultMessage - Default error message if parsing fails
 * @returns Promise<string> - The error message that was displayed
 */
export async function handleApiErrorWithToast(response: Response, defaultMessage: string = 'An error occurred'): Promise<string> {
  const errorMessage = await handleApiError(response, defaultMessage);
  toast.error(errorMessage);
  return errorMessage;
}

/**
 * Wraps API calls with consistent error handling
 * @param apiCall - Function that returns a fetch promise
 * @param successMessage - Success message to show
 * @param errorMessage - Error message to show on failure
 * @returns Promise<boolean> - True if successful, false if error
 */
export async function withErrorHandling(
  apiCall: () => Promise<Response>,
  successMessage?: string,
  errorMessage: string = 'An error occurred'
): Promise<boolean> {
  try {
    const response = await apiCall();
    
    if (!response.ok) {
      await handleApiErrorWithToast(response, errorMessage);
      return false;
    }
    
    if (successMessage) {
      toast.success(successMessage);
    }
    
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : errorMessage;
    toast.error(message);
    return false;
  }
}
