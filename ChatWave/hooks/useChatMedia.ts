
import * as Contacts from 'expo-contacts';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

// Standardized return type for all media selections
export interface MediaResult {
  uri: string;
  type: 'image' | 'video' | 'document';
  name: string;
  size?: number;
  mimeType?: string;
}

// CAMERA HOOK - Take photos with camera
export const useCamera = () => {
  const [loading, setLoading] = useState(false);

  const takePhoto = async (): Promise<MediaResult | null> => {
    setLoading(true);
    try {
      // Request camera permission
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Camera access is required to take photos.'
        );
        return null;
      }

      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8, // Optimize file size
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        return {
          uri: asset.uri,
          type: 'image',
          name: `photo_${Date.now()}.jpg`,
          size: asset.fileSize,
        };
      }

      return null;
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to take photo');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { takePhoto, loading };
};

// GALLERY HOOK - Pick images/videos from gallery
export const useGallery = () => {
  const [loading, setLoading] = useState(false);

  const pickMedia = async (
    mediaType: 'image' | 'video' | 'all' = 'all'
  ): Promise<MediaResult | null> => {
    setLoading(true);
    try {
      // Request media library permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Gallery access is required to select media.'
        );
        return null;
      }

      // Determine media types
      let mediaTypes = ImagePicker.MediaTypeOptions.All;
      if (mediaType === 'image') {
        mediaTypes = ImagePicker.MediaTypeOptions.Images;
      } else if (mediaType === 'video') {
        mediaTypes = ImagePicker.MediaTypeOptions.Videos;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes,
        allowsEditing: true,
        quality: 0.8,
        videoMaxDuration: 60, // 60 seconds max for videos
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        
        // Determine if it's image or video
        const isVideo = asset.type === 'video' || asset.uri.includes('.mp4') || asset.uri.includes('.mov');
        
        return {
          uri: asset.uri,
          type: isVideo ? 'video' : 'image',
          name: `${isVideo ? 'video' : 'photo'}_${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`,
          size: asset.fileSize,
        };
      }

      return null;
    } catch (error) {
      console.error('Gallery picker error:', error);
      Alert.alert('Error', 'Failed to pick media');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { pickMedia, loading };
};

// DOCUMENT PICKER HOOK - Pick documents (PDF, DOC, etc.)
export const useDocumentPicker = () => {
  const [loading, setLoading] = useState(false);

  const pickDocument = async (): Promise<MediaResult | null> => {
    setLoading(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/plain',
          'image/*',
          'video/*',
        ],
        copyToCacheDirectory: true, // Important for upload
        multiple: false,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        
        return {
          uri: asset.uri,
          type: 'document',
          name: asset.name,
          size: asset.size,
          mimeType: asset.mimeType,
        };
      }

      return null;
    } catch (error) {
      console.error('Document picker error:', error);
      Alert.alert('Error', 'Failed to pick document');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { pickDocument, loading };
};

// CONTACTS HOOK - Access device contacts
export const useContacts = () => {
  const [contacts, setContacts] = useState<Contacts.Contact[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchContacts = async (): Promise<Contacts.Contact[] | null> => {
    setLoading(true);
    try {
      // Request contacts permission
      const { status } = await Contacts.requestPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Contacts access is required to share contacts.'
        );
        return null;
      }

      // Fetch contacts with specific fields
      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.Emails,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Image,
          Contacts.Fields.Name,
        ],
      });

      setContacts(data);
      return data;
    } catch (error) {
      console.error('Contacts error:', error);
      Alert.alert('Error', 'Failed to load contacts');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { contacts, fetchContacts, loading };
};

// LOCATION HOOK - Get user's current location
export const useLocation = () => {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getLocation = async (): Promise<Location.LocationObject | null> => {
    setLoading(true);
    setError(null);
    try {
      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        setError('Location permission denied');
        Alert.alert(
          'Permission Denied',
          'Location access is required to share your location.'
        );
        return null;
      }

      // Get current position with high accuracy
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLocation(loc);
      return loc;
    } catch (err: any) {
      const errorMessage = 'Failed to get location';
      setError(errorMessage);
      console.error('Location error:', err);
      Alert.alert('Error', 'Could not get your current location. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { location, getLocation, loading, error };
};

// LIVE LOCATION HOOK - Auto-fetch location on mount
export const useLiveLocation = () => {
  const { location, getLocation, loading, error } = useLocation();

  useEffect(() => {
    getLocation();
  }, []);

  return { 
    location, 
    loading, 
    error, 
    refresh: getLocation 
  };
};

// COMBINED HOOK - All media and sharing options in one hook
export const useChatMedia = () => {
  const { takePhoto, loading: cameraLoading } = useCamera();
  const { pickMedia, loading: galleryLoading } = useGallery();
  const { pickDocument, loading: documentLoading } = useDocumentPicker();
  const { fetchContacts, loading: contactsLoading } = useContacts();
  const { getLocation, loading: locationLoading } = useLocation();

  return {
    // Camera & Gallery
    takePhoto,
    pickImageFromGallery: () => pickMedia('image'),
    pickVideoFromGallery: () => pickMedia('video'),
    pickMedia: () => pickMedia('all'),
    
    // Documents
    pickDocument,
    
    // Contacts & Location
    fetchContacts,
    getLocation,
    
    // Loading states
    loading: cameraLoading || galleryLoading || documentLoading || contactsLoading || locationLoading,
  };
};
