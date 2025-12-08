// Centralized shared types

export interface User {
  uid: string;
  userName: string;
  email: string;
  photoURL?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  createdAt?: any;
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
  groupName?: string;
  groupPhoto?: string;
  memberIds?: string[];
  typingUsers?: TypingUser[];
};

export interface ChatsState {
  previews: ChatPreview[];
  loading: boolean;
  error: string | null;
}

export interface AuthState {
  isLoading: boolean;
  isError: boolean;
  isLoggedIn: boolean;
  user: User | null;
  errorMessage: string | null;
}

