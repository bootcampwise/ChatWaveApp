import { Colors, Fonts } from "@/constants/Color";
import { useRouter } from "expo-router";
import React from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface PollData {
  options: Record<string, { text: string; votes: string[] }>;
  optionOrder?: string[];
  totalVotes: number;
  maxSelections?: number;
}

interface PollMessageProps {
  question: string;
  pollData: PollData | null | undefined;
  isSender: boolean;
  conversationId: string;
  pollId: string;
  currentUserId: string | undefined;
}

export const PollMessage: React.FC<PollMessageProps> = ({
  question,
  pollData,
  isSender,
  conversationId,
  pollId,
  currentUserId,
}) => {
  const router = useRouter();

  if (!pollData) {
    return (
      <View style={styles.pollLoadingContainer}>
        <ActivityIndicator
          size="small"
          color={isSender ? Colors.white : Colors.primary}
        />
      </View>
    );
  }

  if (!pollData.options || typeof pollData.options !== "object") {
    return (
      <View style={styles.pollLoadingContainer}>
        <ActivityIndicator
          size="small"
          color={isSender ? Colors.white : Colors.primary}
        />
      </View>
    );
  }

  let optionsArray: Array<{
    key: string;
    text: string;
    votes: string[];
  }> = [];

  if (
    pollData.optionOrder &&
    Array.isArray(pollData.optionOrder) &&
    pollData.optionOrder.length > 0
  ) {
    optionsArray = pollData.optionOrder
      .filter(
        (key: string) => pollData.options[key] && pollData.options[key].text
      )
      .map((key: string) => {
        const opt = pollData.options[key];
        return {
          key,
          text: opt.text || "",
          votes: Array.isArray(opt.votes) ? opt.votes : [],
        };
      });
  } else {
    optionsArray = Object.entries(pollData.options)
      .filter(
        ([key, opt]: [string, any]) =>
          opt && typeof opt === "object" && opt.text
      )
      .map(([key, opt]: [string, any]) => ({
        key,
        text: opt.text || "",
        votes: Array.isArray(opt.votes) ? opt.votes : [],
      }));
  }

  if (optionsArray.length === 0) {
    return (
      <View style={styles.pollLoadingContainer}>
        <ActivityIndicator
          size="small"
          color={isSender ? Colors.white : Colors.primary}
        />
      </View>
    );
  }

  const maxSelections = pollData.maxSelections;
  const cardStyle = isSender ? styles.pollCardSender : styles.pollCardReceiver;
  const questionStyle = isSender
    ? styles.pollQuestionSender
    : styles.pollQuestionReceiver;
  const subtitleStyle = isSender
    ? styles.pollSubtitleSender
    : styles.pollSubtitleReceiver;
  const viewVotesContainerStyle = isSender
    ? styles.pollViewVotesContainerSender
    : styles.pollViewVotesContainer;
  const viewVotesTextStyle = isSender
    ? styles.pollViewVotesTextSender
    : styles.pollViewVotesText;

  return (
    <View style={cardStyle}>
      <Text style={questionStyle}>{question}</Text>
      <Text style={subtitleStyle}>
        {maxSelections
          ? `Select up to ${maxSelections}`
          : "Select one or more"}
      </Text>
      {optionsArray.map((opt, index) => {
        const voteCount = opt.votes.length;
        const percent =
          pollData.totalVotes > 0
            ? Math.round((voteCount / pollData.totalVotes) * 100)
            : 0;
        const isSelected = opt.votes.includes(currentUserId || "");

        const checkboxStyle = isSender
          ? styles.pollCheckboxSender
          : styles.pollCheckboxReceiver;
        const checkboxSelectedStyle = isSender
          ? styles.pollCheckboxSelectedSender
          : styles.pollCheckboxSelectedReceiver;
        const checkmarkStyle = isSender
          ? styles.pollCheckmarkSender
          : styles.pollCheckmarkReceiver;
        const optionTextStyle = isSender
          ? styles.pollOptionTextSender
          : styles.pollOptionTextReceiver;
        const optionRowStyle = isSender
          ? styles.pollOptionRowSender
          : styles.pollOptionRowReceiver;
        const progressBackgroundStyle = isSender
          ? styles.pollProgressBackgroundSender
          : styles.pollProgressBackgroundReceiver;
        const progressFillStyle = isSender
          ? styles.pollProgressFillSender
          : styles.pollProgressFillReceiver;
        const voteCountStyle = isSender
          ? styles.pollVoteCountSender
          : styles.pollVoteCount;

        return (
          <View key={opt.key || index} style={optionRowStyle}>
            <View style={styles.pollOptionContent}>
              <View
                style={[checkboxStyle, isSelected && checkboxSelectedStyle]}
              >
                {isSelected && <View style={checkmarkStyle} />}
              </View>
              <Text style={optionTextStyle}>{opt.text}</Text>
            </View>
            <View style={styles.pollProgressRow}>
              <View style={progressBackgroundStyle}>
                <View style={[progressFillStyle, { width: `${percent}%` }]} />
              </View>
              <Text style={voteCountStyle}>{voteCount}</Text>
            </View>
          </View>
        );
      })}
      <TouchableOpacity
        onPress={() => {
          router.push({
            pathname: "/chat/poll-details",
            params: {
              conversationId,
              pollId,
              question,
            },
          });
        }}
        style={viewVotesContainerStyle}
      >
        <Text style={viewVotesTextStyle}>View votes</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  pollCardReceiver: {
    backgroundColor: Colors.surface,
    top: 14,
    borderRadius: 16,
    padding: 14,
    maxWidth: 320,
    minWidth: 250,
    marginVertical: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 14,
    borderTopLeftRadius: 0,
    alignSelf: "flex-start",
  },
  pollQuestionReceiver: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
    fontFamily: Fonts.subheading,
  },
  pollSubtitleReceiver: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollOptionRowReceiver: {
    marginBottom: 12,
  },
  pollOptionContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  pollProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  pollCheckboxReceiver: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.primary,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  pollCheckboxSelectedReceiver: {
    backgroundColor: Colors.primary,
  },
  pollCheckmarkReceiver: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.white,
  },
  pollOptionTextReceiver: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    flex: 1,
  },
  pollProgressBackgroundReceiver: {
    height: 2,
    backgroundColor: Colors.bubbleAlt,
    borderRadius: 1,
    overflow: "hidden",
    flex: 1,
    marginRight: 8,
  },
  pollProgressFillReceiver: {
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  pollVoteCount: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollLoadingContainer: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  pollViewVotesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(67,17,106,0.1)",
    alignItems: "center",
  },
  pollViewVotesText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },
  pollCardSender: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 14,
    maxWidth: 320,
    minWidth: 250,
    alignSelf: "flex-end",
    marginVertical: 6,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  pollQuestionSender: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
    fontFamily: Fonts.heading,
  },
  pollSubtitleSender: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollOptionRowSender: {
    marginBottom: 12,
  },
  pollCheckboxSender: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.white,
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  pollCheckboxSelectedSender: {
    backgroundColor: Colors.white,
  },
  pollCheckmarkSender: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  pollOptionTextSender: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    flex: 1,
  },
  pollProgressBackgroundSender: {
    height: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 1,
    overflow: "hidden",
    flex: 1,
    marginRight: 8,
  },
  pollProgressFillSender: {
    height: "100%",
    backgroundColor: Colors.white,
    borderRadius: 1,
  },
  pollVoteCountSender: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollViewVotesContainerSender: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
  },
  pollViewVotesTextSender: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },
});

