import { Colors, Fonts } from "@/constants/Color";
import { PollMessageData } from "@/types";
import { StyleSheet } from "react-native";

interface PollOption {
  text: string;
  votes: string[];
}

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
  pollQuestionReceiver: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 4,
    fontFamily: Fonts.subheading,
  },
  pollQuestionSender: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.white,
    marginBottom: 4,
    fontFamily: Fonts.heading,
  },
  pollSubtitleReceiver: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollSubtitleSender: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginBottom: 12,
    fontFamily: Fonts.bodyAlt,
  },
  pollOptionRowReceiver: {
    marginBottom: 12,
  },
  pollOptionRowSender: {
    marginBottom: 12,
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
  pollCheckmarkReceiver: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.white,
  },
  pollCheckmarkSender: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  pollOptionTextReceiver: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    flex: 1,
  },
  pollOptionTextSender: {
    fontSize: 14,
    color: Colors.white,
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
  pollVoteCount: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollVoteCountSender: {
    fontSize: 14,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
    minWidth: 20,
    textAlign: "right",
  },
  pollViewVotesContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(67,17,106,0.1)",
    alignItems: "center",
  },
  pollViewVotesContainerSender: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
  },
  pollViewVotesText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },
  pollViewVotesTextSender: {
    fontSize: 12,
    color: Colors.white,
    fontWeight: "500",
    fontFamily: Fonts.bodyAlt,
  },
});

export const usePollMessage = (
  pollData: PollMessageData | null | undefined,
  isSender: boolean,
  currentUserId: string | undefined
) => {
  const processPollData = () => {
    if (
      !pollData ||
      !pollData.options ||
      typeof pollData.options !== "object"
    ) {
      return { optionsArray: [], isValid: false };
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
        .filter((entry): entry is [string, PollOption] => {
          const opt = entry[1];
          return opt !== null && typeof opt === "object" && "text" in opt;
        })
        .map(([key, opt]) => ({
          key,
          text: opt.text || "",
          votes: Array.isArray(opt.votes) ? opt.votes : [],
        }));
    }

    return { optionsArray, isValid: optionsArray.length > 0 };
  };

  const { optionsArray, isValid } = processPollData();

  const getOptionStyles = () => {
    return {
      checkboxStyle: isSender
        ? styles.pollCheckboxSender
        : styles.pollCheckboxReceiver,
      checkboxSelectedStyle: isSender
        ? styles.pollCheckboxSelectedSender
        : styles.pollCheckboxSelectedReceiver,
      checkmarkStyle: isSender
        ? styles.pollCheckmarkSender
        : styles.pollCheckmarkReceiver,
      optionTextStyle: isSender
        ? styles.pollOptionTextSender
        : styles.pollOptionTextReceiver,
      optionRowStyle: isSender
        ? styles.pollOptionRowSender
        : styles.pollOptionRowReceiver,
      progressBackgroundStyle: isSender
        ? styles.pollProgressBackgroundSender
        : styles.pollProgressBackgroundReceiver,
      progressFillStyle: isSender
        ? styles.pollProgressFillSender
        : styles.pollProgressFillReceiver,
      voteCountStyle: isSender
        ? styles.pollVoteCountSender
        : styles.pollVoteCount,
    };
  };

  const getPollStyles = () => {
    return {
      cardStyle: isSender ? styles.pollCardSender : styles.pollCardReceiver,
      questionStyle: isSender
        ? styles.pollQuestionSender
        : styles.pollQuestionReceiver,
      subtitleStyle: isSender
        ? styles.pollSubtitleSender
        : styles.pollSubtitleReceiver,
      viewVotesContainerStyle: isSender
        ? styles.pollViewVotesContainerSender
        : styles.pollViewVotesContainer,
      viewVotesTextStyle: isSender
        ? styles.pollViewVotesTextSender
        : styles.pollViewVotesText,
    };
  };

  const calculateOptionData = (
    opt: { key: string; text: string; votes: string[] },
    totalVotes: number
  ) => {
    const voteCount = opt.votes.length;
    const percent =
      totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
    const isSelected = opt.votes.includes(currentUserId || "");

    return { voteCount, percent, isSelected };
  };

  return {
    optionsArray,
    isValid,
    maxSelections: pollData?.maxSelections,
    totalVotes: pollData?.totalVotes || 0,
    getOptionStyles,
    getPollStyles,
    calculateOptionData,
  };
};
