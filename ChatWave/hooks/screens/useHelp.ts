import { HelpSection } from "@/types";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";

export const useHelp = () => {
  const router = useRouter();
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const toggleSection = (sectionId: string) => {
    setExpandedSection(expandedSection === sectionId ? null : sectionId);
    setExpandedItem(null);
  };

  const toggleItem = (itemId: string) => {
    setExpandedItem(expandedItem === itemId ? null : itemId);
  };

  const handleBack = () => {
    router.back();
  };

  const sections: HelpSection[] = useMemo(
    () => [
      {
        id: "getting-started",
        title: "Getting Started",
        items: [
          {
            id: "gs-1",
            question: "How do I create an account?",
            answer:
              "To create an account, open the ChatWave app and tap 'Sign Up'. Enter your email address, create a password, and provide a username. Once you complete the registration, you're ready to start chatting!",
          },
          {
            id: "gs-2",
            question: "How do I add contacts?",
            answer:
              "Go to the Contacts tab and tap the search icon. You can search for users by their username or email. Tap on a contact to view their profile and start a conversation. Your contacts are automatically synced from your device contacts.",
          },
          {
            id: "gs-3",
            question: "How do I start a chat?",
            answer:
              "Go to the Contacts tab, click on a contact, and a chat between you and that user will be created automatically. You can then start sending messages to that contact.",
          },
          {
            id: "gs-4",
            question: "How do I create a group?",
            answer:
              "Tap the floating '+' button on the Messages screen, enter a group name, and add members from your contacts. Once created, you can start chatting with all group members.",
          },
        ],
      },
      {
        id: "messaging-chats",
        title: "Messaging & Chats",
        items: [
          {
            id: "mc-1",
            question: "How do I send a message?",
            answer:
              "Open a chat conversation, type your message in the text input at the bottom, and tap the send button. You can send text messages, images, videos, documents, locations, contacts, and create polls.",
          },
          {
            id: "mc-2",
            question: "How do I send photos or files?",
            answer:
              "Tap the attachment icon (paperclip) in the chat input area. Select 'Image', 'Video', or 'Document' from the options. Choose the file from your device, and it will be uploaded and sent automatically.",
          },
          {
            id: "mc-3",
            question: "How do I create a poll?",
            answer:
              "In a chat, tap the attachment icon and select 'Poll'. Enter your question, add multiple options, and tap 'Create Poll'. Group members can vote, and you can see results in real-time.",
          },
          {
            id: "mc-4",
            question: "How do I share my location?",
            answer:
              "Tap the attachment icon and select 'Location'. Allow location permissions when prompted. Your current location will be shared as a map pin that others can tap to view in their maps app.",
          },
          {
            id: "mc-5",
            question: "What does 'typing...' mean?",
            answer:
              "When you see 'typing...' or a user's name with 'is typing', it means that person is currently typing a message in the chat. This indicator appears in real-time.",
          },
        ],
      },
      {
        id: "calls-media",
        title: "Calls & Media",
        items: [
          {
            id: "cm-1",
            question: "How do I view shared media?",
            answer:
              "In any chat conversation, tap on shared images or videos to view them in full screen. You can zoom in on images and play videos directly within the app.",
          },
          {
            id: "cm-2",
            question: "How do I download files?",
            answer:
              "Tap on any document or media file shared in a chat. For documents, tap the download icon to save it to your device. Images and videos can be saved to your photo gallery.",
          },
          {
            id: "cm-3",
            question: "What file types are supported?",
            answer:
              "ChatWave supports images (JPG, PNG, GIF), videos (MP4, MOV), and documents (PDF, DOC, DOCX, TXT, and more). File size limits may apply for uploads.",
          },
          {
            id: "cm-4",
            question: "Why is my media not uploading?",
            answer:
              "Check your internet connection. Large files may take time to upload. Ensure you have sufficient storage space and that the file format is supported. Try again or contact support if the issue persists.",
          },
        ],
      },
      {
        id: "privacy-security",
        title: "Privacy & Security",
        items: [
          {
            id: "ps-1",
            question: "How do I change my password?",
            answer:
              "Go to Settings > Account > Change Password. Enter your current password, then your new password twice to confirm. Make sure your new password is strong and unique.",
          },
          {
            id: "ps-2",
            question: "Who can see my profile information?",
            answer:
              "Your profile information (name, photo, bio) is visible to users in your contacts and people you chat with. You can control what information is displayed in your account settings.",
          },
          {
            id: "ps-3",
            question: "Is my data secure?",
            answer:
              "Yes, ChatWave uses encryption to protect your messages and data. We follow industry-standard security practices. Your conversations are private and only accessible to you and the recipients.",
          },
          {
            id: "ps-4",
            question: "Can I export my chat history?",
            answer:
              "Chat history export features are available in Settings > Chat. You can export your conversations as a backup before switching devices.",
          },
        ],
      },
    ],
    []
  );

  return {
    sections,
    expandedSection,
    expandedItem,
    toggleSection,
    toggleItem,
    handleBack,
  };
};
