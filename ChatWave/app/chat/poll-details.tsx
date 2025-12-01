import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { voteOnPoll } from "@/store/slices/messagesSlice";
import { Cairo_600SemiBold, useFonts } from "@expo-google-fonts/cairo";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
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

type PollOption = {
  text: string;
  votes: string[];
};

type PollData = {
  question: string;
  options: Record<string, PollOption>;
  optionOrder?: string[]; // Array of option IDs in creation order
  creatorId: string;
  totalVotes: number;
  isActive: boolean;
};

type UserProfile = {
  uid: string;
  profilePicture?: string;
  displayName?: string;
};

const { width } = Dimensions.get("window");

const PollOptionItem = ({
  optionKey,
  option,
  totalVotes,
  isSelected,
  onPress,
}: {
  optionKey: string;
  option: PollOption;
  totalVotes: number;
  isSelected: boolean;
  onPress: () => void;
}) => {
  const voteCount = option.votes.length;
  // Calculate percentage: ensure we use the actual totalVotes from poll data
  // If totalVotes is 0 or invalid, percentage should be 0
  // If there's only 1 vote total and this option has it, it should be 100%
  const percentage =
    totalVotes > 0 && voteCount > 0
      ? Math.round((voteCount / totalVotes) * 100)
      : 0;

  // Ensure percentage doesn't exceed 100% (safety check)
  const finalPercentage = Math.min(100, Math.max(0, percentage));

  const widthValue = useSharedValue(0);

  useEffect(() => {
    widthValue.value = withTiming(finalPercentage, {
      duration: 500,
      easing: Easing.out(Easing.quad),
    });
  }, [finalPercentage]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${widthValue.value}%`,
  }));

  return (
    <TouchableOpacity
      style={styles.optionButton}
      onPress={onPress}
      activeOpacity={0.9}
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
              {finalPercentage}% ({voteCount} votes)
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default function PollDetailsPage() {
  const [fontLoaded] = useFonts({ Cairo_600SemiBold });

  const router = useRouter();
  const dispatch = useAppDispatch();
  const { conversationId, pollId } = useLocalSearchParams<{
    conversationId: string;
    pollId: string;
  }>();
  const [voteInProgress, setVoteInProgress] = useState(false);

  const [pollData, setPollData] = useState<PollData | null>(null);
  const [loading, setLoading] = useState(true);
  const [votedOptionKey, setVotedOptionKey] = useState<string | null>(null);
  const [votedUsers, setVotedUsers] = useState<Record<string, UserProfile>>({});
  const currentUserId = auth.currentUser?.uid;

  useEffect(() => {
    if (!pollId || !conversationId) return;

    const pollRef = doc(db, "conversations", conversationId, "polls", pollId);

    const unsubscribe = onSnapshot(
      pollRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as PollData;
          setPollData(data);

          if (currentUserId) {
            const userVotedOption = Object.keys(data.options).find((key) =>
              data.options[key].votes.includes(currentUserId)
            );
            setVotedOptionKey(userVotedOption || null);
          }

          // Fetch user profiles for voters
          const allVoterIds = new Set<string>();
          Object.values(data.options).forEach((opt) =>
            opt.votes.forEach((uid) => allVoterIds.add(uid))
          );

          const missingUserIds = Array.from(allVoterIds).filter(
            (uid) => !votedUsers[uid]
          );
          if (missingUserIds.length > 0) {
            const newUsers: Record<string, UserProfile> = {};
            await Promise.all(
              missingUserIds.map(async (uid) => {
                try {
                  const userSnap = await getDoc(doc(db, "users", uid));
                  if (userSnap.exists()) {
                    const uData = userSnap.data();
                    newUsers[uid] = {
                      uid,
                      displayName: uData.displayName,
                      profilePicture:
                        uData.profilePicture || uData.photoURL || "",
                    } as UserProfile;
                  }
                } catch (e) {
                  console.error("Error fetching user:", uid, e);
                }
              })
            );
            setVotedUsers((prev) => ({ ...prev, ...newUsers }));
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching poll:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [pollId, conversationId, currentUserId]);

  const handleVote = async (optionKey: string) => {
    if (!currentUserId || !pollData) return;
    if (voteInProgress) return;

    setVoteInProgress(true);

    const prevPoll = pollData;
    const prevVoted = votedOptionKey;

    const optimistic = {
      ...prevPoll,
      options: { ...prevPoll.options },
      totalVotes: prevPoll.totalVotes,
    };

    const cloneVotes = (key: string) => [
      ...(optimistic.options[key]?.votes ?? []),
    ];

    if (prevVoted === optionKey) {
      optimistic.options[optionKey] = {
        ...optimistic.options[optionKey],
        votes: cloneVotes(optionKey).filter((id) => id !== currentUserId),
      };
      optimistic.totalVotes = Math.max(0, optimistic.totalVotes - 1);
    } else {
      if (prevVoted) {
        optimistic.options[prevVoted] = {
          ...optimistic.options[prevVoted],
          votes: cloneVotes(prevVoted).filter((id) => id !== currentUserId),
        };
      }
      optimistic.options[optionKey] = {
        ...optimistic.options[optionKey],
        votes: [...new Set([...cloneVotes(optionKey), currentUserId])],
      };
      if (!prevVoted) optimistic.totalVotes++;
    }

    setPollData(optimistic);
    setVotedOptionKey(prevVoted === optionKey ? null : optionKey);

    try {
      await dispatch(
        voteOnPoll({ conversationId, pollId, optionKey })
      ).unwrap();
    } catch (e) {
      console.error("Vote failed:", e);
      setPollData(prevPoll);
      setVotedOptionKey(prevVoted);
    }

    setVoteInProgress(false);
  };

  if (!fontLoaded) return null;
  if (loading)
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#43116A" />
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

  // Get option keys in the correct order (use optionOrder if available, otherwise sort by order field)
  let optionKeys: string[];
  if (
    (pollData as any).optionOrder &&
    Array.isArray((pollData as any).optionOrder)
  ) {
    // Use stored order array
    optionKeys = (pollData as any).optionOrder.filter(
      (key: string) => pollData.options[key]
    );
  } else {
    // Fallback: sort by order field if it exists, otherwise use Object.keys (not guaranteed order)
    optionKeys = Object.keys(pollData.options).sort((a, b) => {
      const orderA = (pollData.options[a] as any).order ?? 999;
      const orderB = (pollData.options[b] as any).order ?? 999;
      return orderA - orderB;
    });
  }

  const allVoters = optionKeys.flatMap((key) => pollData.options[key].votes);
  const uniqueVoters = Array.from(new Set(allVoters));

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
          {optionKeys.map((key) => {
            const option = pollData.options[key];
            const isSelected = votedOptionKey === key;

            return (
              <PollOptionItem
                key={key}
                optionKey={key}
                option={option}
                totalVotes={pollData.totalVotes}
                isSelected={isSelected}
                onPress={() => handleVote(key)}
              />
            );
          })}
        </View>

        {uniqueVoters.length > 0 && (
          <View style={styles.votedSection}>
            <Text style={styles.votedTitle}>Voted member</Text>
            <View style={styles.avatarsContainer}>
              {uniqueVoters.map((uid, i) => (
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
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#000E08" },
  closeButton: { position: "absolute", right: 24, padding: 4 },
  closeIcon: {
    width: 12,
    height: 12,
    tintColor: "#000E08",
    resizeMode: "contain",
  },
  content: { flex: 1, paddingHorizontal: 24 },
  question: {
    fontSize: 32,
    fontWeight: "700",
    color: "#000E08",
    marginBottom: 32,
    marginTop: 10,
    lineHeight: 40,
    fontFamily: "Cairo_600SemiBold",
  },
  optionsContainer: { gap: 16 },
  optionButton: {
    height: 64,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "#F3F6F6",
  },
  progressBar: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    height: "100%",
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
    borderColor: "#D0D0D0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    backgroundColor: "transparent",
  },
  radioCircleSelected: { backgroundColor: "#000E08", borderColor: "#000E08" },
  textContainer: { flex: 1, flexDirection: "row", alignItems: "center" },
  optionText: {
    fontSize: 16,
    color: "#797C7B",
    fontWeight: "500",
    marginRight: 8,
  },
  optionTextSelected: { color: "#000E08", fontWeight: "600" },
  percentageText: { fontSize: 14, color: "#797C7B", fontWeight: "500" },
  percentageTextSelected: { color: "#000E08", fontWeight: "600" },
  votedSection: { marginTop: 40 },
  votedTitle: { fontSize: 16, color: "#797C7B", marginBottom: 16 },
  avatarsContainer: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  moreAvatar: {
    backgroundColor: "#F3F6F6",
    justifyContent: "center",
    alignItems: "center",
  },
  moreAvatarText: { color: "#797C7B", fontSize: 14, fontWeight: "600" },
  errorText: { fontSize: 16, color: "#999" },
});
