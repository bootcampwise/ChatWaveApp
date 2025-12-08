import CurrentUserProfile from "@/components/CurrentUserProfile";
import OtherUserProfile from "@/components/OtherUserProfile";
import { Colors, Fonts } from "@/constants/Color";
import { Message, OtherUserProfileData } from "@/types";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ContactMessage } from "./ContactMessage";
import { LocationMessage } from "./LocationMessage";
import { PollMessage } from "./PollMessage";
import { TextMessage } from "./TextMessage";

interface MessageItemProps {
  message: Message;
  isMine: boolean;
  type: "direct" | "group";
  otherUserData: OtherUserProfileData | null;
  displayName: string;
  pollDataMap: Record<
    string,
    {
      options: Record<string, { text: string; votes: string[] }>;
      optionOrder?: string[];
      totalVotes: number;
      maxSelections?: number;
    }
  >;
  currentUserId: string | undefined;
  conversationId: string;
  downloadingDocId: string | null;
  onDocumentDownload: (url: string, name: string | undefined, id: string) => void;
}

export const MessageItem: React.FC<MessageItemProps> = ({
  message,
  isMine,
  type,
  otherUserData,
  displayName,
  pollDataMap,
  currentUserId,
  conversationId,
  downloadingDocId,
  onDocumentDownload,
}) => {
  return (
    <View style={styles.messageContainer}>
      {!isMine && (
        <View style={styles.otherUserInfo}>
          <OtherUserProfile
            user={otherUserData}
            size="small"
            showName={false}
            avatarSize={40}
          />
          <View style={styles.otherUserMessageContainer}>
            <Text style={styles.otherUserName}>{displayName}</Text>

            {message.type === "poll" && message.pollId ? (
              <PollMessage
                question={message.text || ""}
                pollData={pollDataMap[message.pollId]}
                isSender={false}
                conversationId={conversationId}
                pollId={message.pollId}
                currentUserId={currentUserId}
              />
            ) : message.type === "location" && message.locationData ? (
              <LocationMessage
                locationData={message.locationData}
                isSender={false}
              />
            ) : message.type === "contact" && message.contactData ? (
              <ContactMessage contactData={message.contactData} />
            ) : (
              <TextMessage
                text={message.text}
                attachmentUrl={message.attachmentUrl}
                attachmentType={message.attachmentType}
                attachmentName={message.attachmentName}
                isSender={false}
                downloadingDocId={downloadingDocId}
                messageId={message.id}
                onDocumentDownload={onDocumentDownload}
              />
            )}
          </View>
        </View>
      )}

      {isMine && (
        <View style={styles.myMessageWrapper}>
          {type === "group" && (
            <View style={styles.myUserInfo}>
              <Text style={styles.myUserLabel}>You</Text>
              <CurrentUserProfile
                size="small"
                showName={false}
                avatarSize={40}
              />
            </View>
          )}
          <View style={styles.myMessageContent}>
            {message.type === "poll" && message.pollId ? (
              <PollMessage
                question={message.text || ""}
                pollData={pollDataMap[message.pollId]}
                isSender={true}
                conversationId={conversationId}
                pollId={message.pollId}
                currentUserId={currentUserId}
              />
            ) : message.type === "location" && message.locationData ? (
              <LocationMessage
                locationData={message.locationData}
                isSender={true}
              />
            ) : message.type === "contact" && message.contactData ? (
              <ContactMessage contactData={message.contactData} />
            ) : (
              <TextMessage
                text={message.text}
                attachmentUrl={message.attachmentUrl}
                attachmentType={message.attachmentType}
                attachmentName={message.attachmentName}
                isSender={true}
                downloadingDocId={downloadingDocId}
                messageId={message.id}
                onDocumentDownload={onDocumentDownload}
              />
            )}
          </View>
        </View>
      )}

      <Text style={[isMine ? styles.myTimeText : styles.theirTimeText]}>
        {message.createdAt
          ? new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : ""}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    marginBottom: 24,
  },
  otherUserInfo: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginRight: "auto",
    maxWidth: "85%",
    width: "100%",
  },
  otherUserMessageContainer: {
    flex: 1,
    minWidth: 0,
  },
  otherUserName: {
    fontFamily: Fonts.body,
    fontSize: 14,
    top: 10,
    fontWeight: "bold",
    color: Colors.text,
    marginBottom: 4,
    marginLeft: 12,
    lineHeight: 18,
  },
  myMessageWrapper: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
    maxWidth: "80%",
  },
  myUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    marginBottom: 4,
    gap: 10,
  },
  myUserLabel: {
    fontFamily: Fonts.title,
    fontSize: 14,
    fontWeight: "700",
    color: Colors.text,
    marginRight: 4,
  },
  myMessageContent: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  theirTimeText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    marginLeft: 56,
    textAlign: "left",
  },
  myTimeText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 4,
    textAlign: "right",
    alignSelf: "flex-end",
  },
});

