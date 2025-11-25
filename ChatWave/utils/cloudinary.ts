import { Alert } from 'react-native';


const CLOUDINARY_CLOUD_NAME = 'YOUR_CLOUD_NAME'; // 'dfgz4koce'
const CLOUDINARY_UPLOAD_PRESET = 'YOUR_UPLOAD_PRESET'; 

// TYPES

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  format: string;
  resourceType: string;
  bytes: number;
}

export type MediaType = 'image' | 'video' | 'document';

// ========================================
// MAIN UPLOAD FUNCTION
// ========================================
/**
 * Uploads a file to Cloudinary
 * 
 * @param uri - Local file URI from ImagePicker or DocumentPicker
 * @param type - Type of media: 'image', 'video', or 'document'
 * @returns Promise with upload result containing URL and metadata
 * 
 */
export const uploadToCloudinary = async (
  uri: string,
  type: MediaType
): Promise<CloudinaryUploadResult> => {
  try {
    // Validate configuration
    if (CLOUDINARY_CLOUD_NAME === 'YOUR_CLOUD_NAME' || CLOUDINARY_UPLOAD_PRESET === 'YOUR_UPLOAD_PRESET') {
      throw new Error(
        'Cloudinary credentials not configured. Please update utils/cloudinary.ts'
      );
    }

    // Determine Cloudinary resource type
    const resourceType = getResourceType(type);

    // Build FormData
    const formData = new FormData();
    
    // Append file
    formData.append('file', {
      uri,
      type: getMimeType(type),
      name: `upload_${Date.now()}${getFileExtension(type)}`,
    } as any);

    // Append upload preset (required for unsigned uploads)
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    // Optional: Add folder organization
    formData.append('folder', `chatwave/${type}s`);

    // Optional: Add tags for better organization
    formData.append('tags', `chatwave,${type}`);

    // Build upload URL
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    console.log(`[Cloudinary] Uploading ${type} to ${resourceType}...`);

    // Upload to Cloudinary
    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    // Check response status
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Cloudinary] Upload failed:', errorText);
      throw new Error(`Upload failed with status ${response.status}`);
    }

    // Parse response
    const data = await response.json();

    console.log('[Cloudinary] Upload successful:', data.secure_url);

    // Return standardized result
    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format,
      resourceType: data.resource_type,
      bytes: data.bytes,
    };
  } catch (error: any) {
    console.error('[Cloudinary] Upload error:', error);
    
    // User-friendly error message
    Alert.alert(
      'Upload Failed',
      'Failed to upload file. Please check your internet connection and try again.'
    );

    throw new Error(error.message || 'Failed to upload to Cloudinary');
  }
};

// ========================================
// HELPER FUNCTIONS
// ========================================

/**
 * Determines Cloudinary resource type based on media type
 */
function getResourceType(type: MediaType): 'image' | 'video' | 'raw' {
  switch (type) {
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'document':
      return 'raw'; // Documents use 'raw' resource type
    default:
      return 'raw';
  }
}

/**
 * Returns appropriate MIME type for FormData
 */
function getMimeType(type: MediaType): string {
  switch (type) {
    case 'image':
      return 'image/jpeg';
    case 'video':
      return 'video/mp4';
    case 'document':
      return 'application/octet-stream'; // Generic binary
    default:
      return 'application/octet-stream';
  }
}

/**
 * Returns file extension based on type
 */
function getFileExtension(type: MediaType): string {
  switch (type) {
    case 'image':
      return '.jpg';
    case 'video':
      return '.mp4';
    case 'document':
      return '.pdf'; // Default, actual extension may vary
    default:
      return '';
  }
}

// ========================================
// UPLOAD WITH PROGRESS (Advanced)
// ========================================
/**
 * Upload with progress callback
 * Note: Progress tracking requires XMLHttpRequest or custom implementation
 * This is a placeholder for future enhancement
 */
export const uploadWithProgress = async (
  uri: string,
  type: MediaType,
  onProgress?: (progress: number) => void
): Promise<CloudinaryUploadResult> => {
  // TODO: Implement XMLHttpRequest with progress tracking
  // For now, just use standard upload
  if (onProgress) {
    onProgress(0);
  }
  
  const result = await uploadToCloudinary(uri, type);
  
  if (onProgress) {
    onProgress(100);
  }
  
  return result;
};

// ========================================
// DELETE FROM CLOUDINARY (Optional)
// ========================================
/**
 * Delete a file from Cloudinary
 * Note: Requires authentication token, typically done on backend
 */
export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  // This typically requires your API secret, so it should be done on backend
  console.warn('Delete function should be implemented on your backend for security');
  throw new Error('Delete function not implemented - use backend API');
};
