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

export type PollMessageData = {
  options: Record<string, { text: string; votes: string[] }>;
  optionOrder?: string[];
  totalVotes: number;
  maxSelections?: number;
};

export type PollDataMap = Record<string, PollMessageData>;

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
  containerStyle?:
    | import("react-native").ViewStyle
    | import("react-native").ViewStyle[];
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
  containerStyle?:
    | import("react-native").ViewStyle
    | import("react-native").ViewStyle[];
  onPress?: () => void;
  showQRCode?: boolean;
  avatarSize?: number;
}

export interface InitialAvatarProps {
  name?: string | null;
  size?: number;
  containerStyle?:
    | import("react-native").ViewStyle
    | import("react-native").ViewStyle[];
}

export interface ShareOption {
  id: string;
  icon: number;
  title: string;
  subtitle: string;
  onPress: () => void;
}

export interface ShareContentModalProps {
  visible: boolean;
  onClose: () => void;
  onAttachmentSelect: (attachment: {
    uri: string;
    type: "image" | "video" | "document";
    name?: string;
  }) => void;
  conversationId: string;
  type?: string;
  otherUserId?: string;
}

export interface PollOptionItemProps {
  optionKey: string;
  option: PollOption;
  totalVotes: number;
  isSelected: boolean;
  onPress: () => void;
  voteInProgress: boolean;
}

export interface PollMessageProps {
  question: string;
  pollData: PollMessageData | null | undefined;
  isSender: boolean;
  conversationId: string;
  pollId: string;
  currentUserId: string | undefined;
}

export interface TextMessageProps {
  text?: string;
  attachmentUrl?: string | null;
  attachmentType?: string | null;
  attachmentName?: string | null;
  isSender: boolean;
  downloadingDocId: string | null;
  messageId: string;
  onDocumentDownload: (
    url: string,
    name: string | undefined,
    id: string
  ) => void;
}

export interface ContactMessageProps {
  contactData: ContactData;
}

export interface LocationMessageProps {
  locationData: LocationData;
  isSender: boolean;
}

export interface VideoPlayerProps {
  videoUrl: string;
  isSender: boolean;
}

export interface MessageItemProps {
  message: Message;
  isMine: boolean;
  type: "direct" | "group";
  otherUserData: OtherUserProfileData | null;
  displayName: string;
  pollDataMap: PollDataMap;
  currentUserId: string | undefined;
  conversationId: string;
  downloadingDocId: string | null;
  onDocumentDownload: (
    url: string,
    name: string | undefined,
    id: string
  ) => void;
}

export interface SearchContactScreenProps {
  onClose: () => void;
}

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

export interface MenuItem {
  image: number;
  title: string;
  subtitle?: string;
  route: string | null;
}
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
