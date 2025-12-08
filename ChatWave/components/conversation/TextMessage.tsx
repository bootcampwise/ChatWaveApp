import { Colors, Fonts } from "@/constants/Color";
import { MaterialIcons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { VideoPlayer } from "./VideoPlayer";

interface TextMessageProps {
  text?: string;
  attachmentUrl?: string;
  attachmentType?: string;
  attachmentName?: string;
  isSender: boolean;
  downloadingDocId: string | null;
  messageId: string;
  onDocumentDownload: (url: string, name: string | undefined, id: string) => void;
}

export const TextMessage: React.FC<TextMessageProps> = ({
  text,
  attachmentUrl,
  attachmentType,
  attachmentName,
  isSender,
  downloadingDocId,
  messageId,
  onDocumentDownload,
}) => {
  const bubbleStyle = isSender ? styles.myBubble : styles.theirBubble;
  const textStyle = isSender ? styles.myText : styles.theirText;
  const documentPreviewStyle = isSender
    ? [styles.documentPreview, styles.documentPreviewSender]
    : styles.documentPreview;
  const documentNameStyle = isSender
    ? [styles.documentName, styles.documentNameSender]
    : styles.documentName;
  const documentDownloadTextStyle = isSender
    ? styles.documentDownloadTextSender
    : styles.documentDownloadText;

  return (
    <>
      {attachmentUrl && attachmentType === "image" && (
        <Image
          source={{ uri: attachmentUrl }}
          style={styles.messageImage}
          resizeMode="cover"
        />
      )}

      {attachmentUrl && attachmentType === "video" && (
        <VideoPlayer videoUrl={attachmentUrl} isSender={isSender} />
      )}

      {attachmentUrl && attachmentType === "document" && (
        <TouchableOpacity
          style={documentPreviewStyle}
          onPress={() =>
            onDocumentDownload(attachmentUrl, attachmentName, messageId)
          }
          disabled={downloadingDocId === messageId}
          activeOpacity={0.7}
        >
          <Image
            source={require("../../assets/images/document.png")}
            style={styles.documentIcon}
          />
          <View style={styles.documentTextContainer}>
            <Text style={documentNameStyle} numberOfLines={1}>
              {attachmentName || "Document"}
            </Text>
            <Text style={documentDownloadTextStyle}>Tap to download</Text>
          </View>
          {downloadingDocId === messageId ? (
            <ActivityIndicator
              size="small"
              color={isSender ? Colors.white : Colors.primary}
              style={styles.documentLoadingIndicator}
            />
          ) : (
            <MaterialIcons
              name="download"
              size={20}
              color={isSender ? Colors.white : Colors.primary}
            />
          )}
        </TouchableOpacity>
      )}

      {text && (
        <View style={bubbleStyle}>
          <Text style={textStyle}>{text}</Text>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  theirBubble: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 14,
    borderRadius: 16,
    borderTopLeftRadius: 0,
    maxWidth: "100%",
    alignSelf: "flex-start",
  },
  theirText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    fontWeight: "400",
    color: Colors.text,
    lineHeight: 20,
  },
  myBubble: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 15,
    borderTopRightRadius: 0,
    maxWidth: 250,
  },
  myText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    fontWeight: "400",
    color: Colors.white,
    lineHeight: 16,
    textAlign: "left",
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
  },
  documentPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    maxWidth: 250,
    borderWidth: 1,
    borderColor: "rgba(67,17,106,0.1)",
  },
  documentPreviewSender: {
    backgroundColor: Colors.primary,
    alignSelf: "flex-end",
    borderColor: "rgba(255,255,255,0.1)",
  },
  documentIcon: {
    width: 32,
    height: 32,
    marginRight: 10,
  },
  documentTextContainer: {
    flex: 1,
    marginRight: 8,
  },
  documentName: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    marginBottom: 2,
  },
  documentNameSender: {
    color: Colors.white,
  },
  documentDownloadText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: Fonts.bodyAlt,
    fontStyle: "italic",
  },
  documentDownloadTextSender: {
    color: "rgba(255,255,255,0.7)",
  },
  documentLoadingIndicator: {
    marginLeft: 8,
  },
});

