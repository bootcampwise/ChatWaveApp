import { auth, db } from "@/firebase/firebase";
import { useAppDispatch } from "@/hooks/redux";
import { voteOnPoll } from "@/store/slices/messagesSlice";
import { PollData, UserProfile } from "@/types";
import { useLocalSearchParams } from "expo-router";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";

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
                  // Error fetching user
                }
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
      setPollData(prevPoll);
      setVotedOptionKey(prevVoted);
    }

    setVoteInProgress(false);
  };

  return {
    pollData,
    loading,
    votedOptionKey,
    votedUsers,
    voteInProgress,
    handleVote,
  };
};

