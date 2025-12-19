import { Colors, Fonts } from "@/constants/Color";
import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  myBubble: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 15,
    borderTopRightRadius: 0,
    maxWidth: 250,
  },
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
  myText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 12,
    fontWeight: "400",
    color: Colors.white,
    lineHeight: 16,
    textAlign: "left",
  },
  theirText: {
    fontFamily: Fonts.bodyAlt,
    fontSize: 14,
    fontWeight: "400",
    color: Colors.text,
    lineHeight: 20,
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
});

export const useTextMessage = (isSender: boolean) => {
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

  return {
    bubbleStyle,
    textStyle,
    documentPreviewStyle,
    documentNameStyle,
    documentDownloadTextStyle,
  };
};
