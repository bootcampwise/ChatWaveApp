import { Colors } from "@/constants/Color";
import { useTextMessage } from "@/hooks/components/useTextMessage";
import { TextMessageProps } from "@/types";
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
  const {
    bubbleStyle,
    textStyle,
    documentPreviewStyle,
    documentNameStyle,
    documentDownloadTextStyle,
  } = useTextMessage(isSender);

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
          onPress={() => {
            onDocumentDownload(
              attachmentUrl!,
              attachmentName ?? undefined,
              messageId
            );
          }}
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
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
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
  documentLoadingIndicator: {
    marginLeft: 8,
  },
});
