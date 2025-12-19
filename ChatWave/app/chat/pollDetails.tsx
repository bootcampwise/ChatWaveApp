import { Colors, Fonts } from "@/constants/Color";
import { usePollDetails } from "@/hooks/screens/usePollDetails";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { PollOption } from "@/types";

const PollOptionItem = ({
  optionKey,
  option,
  totalVotes,
  isSelected,
  onPress,
  voteInProgress,
}: {
  optionKey: string;
  option: PollOption;
  totalVotes: number;
  isSelected: boolean;
  onPress: () => void;
  voteInProgress: boolean;
}) => {
  const voteCount = Array.isArray(option.votes) ? option.votes.length : 0;
  const percentage =
    totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;

  const widthValue = useSharedValue(0);

  useEffect(() => {
    widthValue.value = withTiming(percentage, {
      duration: 500,
      easing: Easing.out(Easing.quad),
    });
  }, [percentage]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${widthValue.value}%`,
  }));

  return (
    <TouchableOpacity
      style={styles.optionButton}
      onPress={onPress}
      activeOpacity={0.9}
      disabled={voteInProgress}
    >
      <Animated.View
        style={[
          styles.progressBar,
          animatedStyle,
          { backgroundColor: isSelected ? "#DCC6EC" : "#F3F6F6" },
        ]}
      />

      <View style={styles.optionContent}>
        <View
          style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}
        >
          {isSelected && (
            <MaterialIcons name="check" size={14} color="#FFFFFF" />
          )}
        </View>

        <View style={styles.textContainer}>
          <Text
            style={[styles.optionText, isSelected && styles.optionTextSelected]}
          >
            {option.text}
          </Text>
          {totalVotes > 0 && (
            <Text
              style={[
                styles.percentageText,
                isSelected && styles.percentageTextSelected,
              ]}
            >
              {percentage}% ({voteCount} votes)
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default function PollDetailsPage() {
  const router = useRouter();
  const {
    pollData,
    loading,
    votedOptionKey,
    votedUsers,
    voteInProgress,
    handleVote,
    optionKeys,
    uniqueVoters,
  } = usePollDetails();

  if (loading)
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  if (!pollData)
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeButton}
          >
            <Image
              source={require("../../assets/images/cross.png")}
              style={styles.closeIcon}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>Poll not found</Text>
        </View>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Poll Details</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeButton}
        >
          <Image
            source={require("../../assets/images/cross.png")}
            style={styles.closeIcon}
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.question}>{pollData.question}</Text>

        <View style={styles.optionsContainer}>
          {optionKeys.map((key: string) => {
            const option = pollData.options[key];
            if (!option) return null;
            
            const isSelected = votedOptionKey === key;

            return (
              <PollOptionItem
                key={key}
                optionKey={key}
                option={option}
                totalVotes={pollData.totalVotes || 0}
                isSelected={isSelected}
                onPress={() => handleVote(key)}
                voteInProgress={voteInProgress}
              />
            );
          })}

        </View>

        {uniqueVoters.length > 0 && (
          <View style={styles.votedSection}>
            <Text style={styles.votedTitle}>Voted member</Text>
            <View style={styles.avatarsContainer}>
              {uniqueVoters.map((uid: string, i: number) => (
                <Image
                  key={uid}
                  source={{
                    uri:
                      votedUsers[uid]?.profilePicture ||
                      `https://i.pravatar.cc/150?u=${uid}`,
                  }}
                  style={[styles.avatar, { marginLeft: i === 0 ? 0 : -12 }]}
                />
              ))}
              {uniqueVoters.length > 5 && (
                <View
                  style={[
                    styles.avatar,
                    styles.moreAvatar,
                    { marginLeft: -12 },
                  ]}
                >
                  <Text style={styles.moreAvatarText}>+</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.white },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "500",
    color: Colors.text,
    fontFamily: Fonts.body,
  },
  closeButton: { position: "absolute", right: 24, padding: 4 },
  closeIcon: {
    width: 12,
    height: 12,
    tintColor: Colors.text,
    resizeMode: "contain",
  },
  content: { flex: 1, paddingHorizontal: 24 },
  question: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 24,
    marginTop: 10,
    fontFamily: Fonts.heading,
  },
  optionsContainer: { gap: 16 },
  optionButton: {
    height: 64,
    borderRadius: 16,
    backgroundColor: Colors.white,
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  progressBar: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    height: "100%",
    backgroundColor: Colors.surfaceAlt,
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    zIndex: 1,
    height: "100%",
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    backgroundColor: "transparent",
  },
  radioCircleSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  textContainer: { flex: 1, flexDirection: "row", alignItems: "center" },
  optionText: {
    fontSize: 16,
    color: Colors.textMuted,
    fontWeight: "500",
    marginRight: 8,
    fontFamily: Fonts.body,
  },
  optionTextSelected: { color: Colors.text, fontWeight: "600", fontFamily: Fonts.body },
  percentageText: { fontSize: 14, color: Colors.textMuted, fontWeight: "500", fontFamily: Fonts.bodyAlt },
  percentageTextSelected: { color: Colors.primary, fontWeight: "600", fontFamily: Fonts.bodyAlt },
  votedSection: { marginTop: 40 },
  votedTitle: { fontSize: 16, color: Colors.textMuted, marginBottom: 16, fontFamily: Fonts.body },
  avatarsContainer: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  moreAvatar: {
    backgroundColor: Colors.surfaceAlt,
    justifyContent: "center",
    alignItems: "center",
  },
  moreAvatarText: { color: Colors.textMuted, fontSize: 14, fontWeight: "600", fontFamily: Fonts.body },
  errorText: { fontSize: 16, color: Colors.text, fontFamily: Fonts.body },
});
