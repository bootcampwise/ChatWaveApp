import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { voteOnPoll } from "@/store/slices/messagesSlice";
import { PollData, PollOption, UserProfile } from "@/types";
import { useLocalSearchParams } from "expo-router";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export const usePollDetails = () => {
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

  const isVotingRef = useRef<boolean>(false);
  const votingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastVotedOptionRef = useRef<string | null>(null);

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
            const userVotedOption = Object.keys(data.options).find((key) => {
              const option = data.options[key];
              return (
                option &&
                Array.isArray(option.votes) &&
                option.votes.includes(currentUserId)
              );
            });
            setVotedOptionKey(userVotedOption || null);
          }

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
                } catch (e) {}
              })
            );
            setVotedUsers((prev) => ({ ...prev, ...newUsers }));
          }
        }
        setLoading(false);
      },
      (error) => {
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
      if (votingTimeoutRef.current) {
        clearTimeout(votingTimeoutRef.current);
      }
      isVotingRef.current = false;
      lastVotedOptionRef.current = null;
    };
  }, [pollId, conversationId, currentUserId]);

  const handleVote = async (optionKey: string) => {
    if (!currentUserId || !pollData) return;
    if (voteInProgress || isVotingRef.current) return;

    if (votingTimeoutRef.current) {
      clearTimeout(votingTimeoutRef.current);
      votingTimeoutRef.current = null;
    }

    isVotingRef.current = true;
    lastVotedOptionRef.current = optionKey;
    setVoteInProgress(true);

    const prevPoll = pollData;
    const prevVoted = votedOptionKey;

    const optimistic = {
      ...prevPoll,
      options: { ...prevPoll.options },
      totalVotes: prevPoll.totalVotes,
    };

    const cloneVotes = (key: string): string[] => {
      const option = optimistic.options[key];
      return option && Array.isArray(option.votes) ? [...option.votes] : [];
    };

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

      const newVotes = cloneVotes(optionKey);
      if (!newVotes.includes(currentUserId)) {
        newVotes.push(currentUserId);
      }
      optimistic.options[optionKey] = {
        ...optimistic.options[optionKey],
        votes: newVotes,
      };

      if (!prevVoted) {
        optimistic.totalVotes = (optimistic.totalVotes || 0) + 1;
      }
    }

    setPollData(optimistic);
    setVotedOptionKey(prevVoted === optionKey ? null : optionKey);

    try {
      await dispatch(
        voteOnPoll({ conversationId, pollId, optionKey })
      ).unwrap();

      votingTimeoutRef.current = setTimeout(() => {
        isVotingRef.current = false;
        lastVotedOptionRef.current = null;
        setVoteInProgress(false);
        votingTimeoutRef.current = null;
      }, 800);
    } catch (e) {
      setPollData(prevPoll);
      setVotedOptionKey(prevVoted);
      isVotingRef.current = false;
      lastVotedOptionRef.current = null;
      setVoteInProgress(false);
      if (votingTimeoutRef.current) {
        clearTimeout(votingTimeoutRef.current);
        votingTimeoutRef.current = null;
      }
    }
  };

  const optionKeys = useMemo(() => {
    if (!pollData) return [];
    return pollData.optionOrder &&
      Array.isArray(pollData.optionOrder) &&
      pollData.optionOrder.length > 0
      ? pollData.optionOrder.filter((key: string) => pollData.options[key])
      : Object.keys(pollData.options);
  }, [pollData]);

  const allVoters = useMemo(() => {
    if (!pollData) return [];
    return optionKeys.flatMap(
      (key: string) => pollData.options[key]?.votes || []
    );
  }, [pollData, optionKeys]);

  const uniqueVoters = useMemo(() => {
    return Array.from(new Set(allVoters)) as string[];
  }, [allVoters]);

  return {
    pollData,
    loading,
    votedOptionKey,
    votedUsers,
    voteInProgress,
    handleVote,
    optionKeys,
    allVoters,
    uniqueVoters,
  };
};

export const usePollOptionItem = (option: PollOption, totalVotes: number) => {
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

  return { voteCount, percentage, animatedStyle };
};
