import { Colors } from "@/constants/Color";
import { usePollMessage } from "@/hooks/components/usePollMessage";
import { PollMessageProps } from "@/types";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export const PollMessage: React.FC<PollMessageProps> = ({
  question,
  pollData,
  isSender,
  conversationId,
  pollId,
  currentUserId,
}) => {
  const router = useRouter();
  const {
    optionsArray,
    isValid,
    maxSelections,
    totalVotes,
    getOptionStyles,
    getPollStyles,
    calculateOptionData,
  } = usePollMessage(pollData, isSender, currentUserId);

  if (!pollData || !isValid) {
    return (
      <View style={styles.pollLoadingContainer}>
        <ActivityIndicator
          size="small"
          color={isSender ? Colors.white : Colors.primary}
        />
      </View>
    );
  }

  const {
    cardStyle,
    questionStyle,
    subtitleStyle,
    viewVotesContainerStyle,
    viewVotesTextStyle,
  } = getPollStyles();

  return (
    <View style={cardStyle}>
      <Text style={questionStyle}>{question}</Text>
      <Text style={subtitleStyle}>
        {maxSelections ? `Select up to ${maxSelections}` : "Select one or more"}
      </Text>
      {optionsArray.map((opt, index) => {
        const { voteCount, percent, isSelected } = calculateOptionData(
          opt,
          totalVotes
        );
        const {
          checkboxStyle,
          checkboxSelectedStyle,
          checkmarkStyle,
          optionTextStyle,
          optionRowStyle,
          progressBackgroundStyle,
          progressFillStyle,
          voteCountStyle,
        } = getOptionStyles();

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
            pathname: "/chat/PollDetails",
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
  pollLoadingContainer: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
