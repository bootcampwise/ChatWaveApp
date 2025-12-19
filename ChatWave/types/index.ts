// Centralized shared types

// ==================== USER TYPES ====================
export interface User {
  uid: string;
  userName: string;
  email: string;
  photoURL?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  createdAt?: string | Date | unknown;
}

export interface UserData {
  uid: string;
  userName: string;
  email: string;
  photoURL?: string | null;
  address?: string | null;
  phoneNumber?: string | null;
  bio?: string | null;
}

export interface UserProfile {
  uid: string;
  profilePicture?: string;
  displayName?: string;
}

export interface FirebaseUserProfile {
  uid?: string;
  userName?: string;
  email?: string;
  photoURL?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  createdAt?: unknown;
}

// ==================== AUTH TYPES ====================
export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData extends LoginData {
  confirmPassword: string;
  userName: string;
}

export interface UpdateProfileData {
  userName?: string;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
}

export interface AuthState {
  isLoading: boolean;
  isError: boolean;
  isLoggedIn: boolean;
  user: User | null;
  errorMessage: string | null;
}

// ==================== FORM TYPES ====================
export interface AccountSettingsFormValues {
  userName: string;
  phoneNumber: string;
  address: string;
  bio: string;
}

export interface ChangePasswordFormValues {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordFormValues {
  email: string;
}

// ==================== CONVERSATION TYPES ====================
export type ConversationType = "direct" | "group";

export type TypingUser = {
  userId: string;
  userName: string;
  lastUpdated: number;
};

export type ChatPreview = {
  conversationId: string;
  lastMessageText: string;
  lastMessageBy: string;
  lastMessageTime: string | null;
  unreadCount: number;
  type: ConversationType;
  otherUserId?: string;
  otherUserName?: string;
  otherUserPhoto?: string;
  otherUserOnline?: boolean;
  groupName?: string;
  groupPhoto?: string;
  memberIds?: string[];
  typingUsers?: TypingUser[];
  isMuted?: boolean;
};

export interface ChatsState {
  previews: ChatPreview[];
  loading: boolean;
  error: string | null;
}

// ==================== MESSAGE TYPES ====================
export type ContactData = {
  name: string;
  phoneNumbers: string[];
  emails: string[];
  imageUri: string | null;
};

export type LocationData = {
  latitude: number;
  longitude: number;
  address?: string;
};

export type Message = {
  id: string;
  senderId: string;
  text: string;
  attachmentUrl: string | null;
  attachmentType?: string | null;
  attachmentName?: string | null;
  createdAt: string | null;
  readBy: string[];
  type: "text" | "image" | "file" | "poll" | "contact" | "location";
  pollId?: string;
  contactData?: ContactData | null;
  locationData?: LocationData | null;
};

export interface MessageState {
  messages: Message[];
  loading: boolean;
  error: string | null;
  activeConversationId: string | null;
  typingUsers: TypingUser[];
}

// ==================== POLL TYPES ====================
export type PollOption = {
  text: string;
  votes: string[];
};

export type PollData = {
  question: string;
  options: Record<string, PollOption>;
  creatorId: string;
  totalVotes: number;
  isActive: boolean;
  optionOrder?: string[];
};

// ==================== CONTACT TYPES ====================
export interface ContactUser {
  uid: string;
  userName: string;
  email: string;
  photoURL: string | null;
  bio?: string;
}

export interface ContactState {
  list: ContactUser[];
  filteredList: ContactUser[];
  searchQuery: string;
  isLoading: boolean;
}

// ==================== MEDIA TYPES ====================
export interface MediaItem {
  id: string;
  url: string;
  type: "image" | "video";
  createdAt?: number;
}

export interface MediaResult {
  uri: string;
  type: "image" | "video" | "document";
  name: string;
  size?: number;
  mimeType?: string;
}

// ==================== COMPONENT PROP TYPES ====================
export interface OtherUserProfileData {
  userId: string;
  userName: string;
  photoURL?: string | null;
  bio?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  isOnline?: boolean;
}

export interface OtherUserProfileProps {
  user: OtherUserProfileData | null;
  size?: "small" | "medium" | "large";
  showName?: boolean;
  showBio?: boolean;
  showOnlineDot?: boolean;
  containerStyle?: import("react-native").ViewStyle | import("react-native").ViewStyle[];
  onPress?: () => void;
  avatarSize?: number;
  avatarBackgroundColor?: string;
  showUsername?: boolean;
}

export interface CurrentUserProfileProps {
  size?: "small" | "medium" | "large";
  showName?: boolean;
  showBio?: boolean;
  showStatus?: boolean;
  statusText?: string;
  containerStyle?: import("react-native").ViewStyle | import("react-native").ViewStyle[];
  onPress?: () => void;
  showQRCode?: boolean;
  avatarSize?: number;
}

export interface InitialAvatarProps {
  name?: string | null;
  size?: number;
  containerStyle?: import("react-native").ViewStyle | import("react-native").ViewStyle[];
}

export interface ShareOption {
  id: string;
  icon: number | React.ComponentType<{ size?: number; color?: string }>;
  title: string;
  subtitle: string;
  onPress: () => void;
}

export interface ShareContentModalProps {
  visible: boolean;
  onClose: () => void;
  onAttachmentSelect: (attachment: { uri: string; type: "image" | "video" | "document"; name?: string }) => void;
  conversationId: string;
  type?: string;
  otherUserId?: string;
}

export interface SearchContactScreenProps {
  onClose: () => void;
}

// ==================== HELP TYPES ====================
export interface HelpSection {
  id: string;
  title: string;
  items: HelpItem[];
}

export interface HelpItem {
  id: string;
  question: string;
  answer: string;
}

// ==================== SETTINGS TYPES ====================
export interface MenuItem {
  image: number;
  title: string;
  subtitle?: string;
  route: string | null;
}

// ==================== MESSAGES TYPES ====================
export interface StatusItem {
  id: string;
  name: string;
  image: string;
  hasStory: boolean;
}

export interface ChatRowData {
  unread: number;
  isMine: boolean;
  timeDisplay: string;
  isGroup: boolean;
  displayName: string;
  displayPhoto: string | undefined;
  typingUsers: TypingUser[];
  isTyping: boolean;
  userProfileData: OtherUserProfileData | null;
}

