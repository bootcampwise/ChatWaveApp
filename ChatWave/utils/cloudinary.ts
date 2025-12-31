import { Alert } from "react-native";

const CLOUDINARY_CLOUD_NAME = "dfgz4koce";
const CLOUDINARY_UPLOAD_PRESET = "my-uploads";

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  format: string;
  resourceType: string;
  bytes: number;
}

export type MediaType = "image" | "video" | "document";

export const uploadToCloudinary = async (
  uri: string,
  type: MediaType
): Promise<CloudinaryUploadResult> => {
  try {
    const resourceType = getResourceType(type);
    const formData = new FormData();

    formData.append("file", {
      uri,
      type: getMimeType(type),
      name: `upload_${Date.now()}${getFileExtension(type)}`,
    } as unknown as Blob);

    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", `chatwave/${type}s`);
    formData.append("tags", `chatwave,${type}`);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    const response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Upload failed with status ${response.status}`);
    }

    const data = await response.json();

    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format,
      resourceType: data.resource_type,
      bytes: data.bytes,
    };
  } catch (error: unknown) {
    Alert.alert(
      "Upload Failed",
      "Failed to upload file. Please check your internet connection and try again."
    );

    const errorMessage =
      error instanceof Error ? error.message : "Failed to upload to Cloudinary";
    throw new Error(errorMessage);
  }
};

function getResourceType(type: MediaType): "image" | "video" | "raw" {
  switch (type) {
    case "image":
      return "image";
    case "video":
      return "video";
    case "document":
      return "raw";
    default:
      return "raw";
  }
}

function getMimeType(type: MediaType): string {
  switch (type) {
    case "image":
      return "image/jpeg";
    case "video":
      return "video/mp4";
    case "document":
      return "application/octet-stream";
    default:
      return "application/octet-stream";
  }
}

function getFileExtension(type: MediaType): string {
  switch (type) {
    case "image":
      return ".jpg";
    case "video":
      return ".mp4";
    case "document":
      return ".pdf";
    default:
      return "";
  }
}
