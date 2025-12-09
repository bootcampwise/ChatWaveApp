import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { createGroupConversation } from "@/store/slices/chatPreviewsSlice";
import { ContactUser } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Alert } from "react-native";

export const useCreateGroup = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams();
  const { list: contacts } = useAppSelector((state) => state.contacts);
  const currentUser = auth.currentUser;

  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<ContactUser[]>([]);
  const [tags] = useState(["Group work", "Team relationship"]);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!currentUser?.uid) return;

      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          setUserProfile(userDocSnap.data());
        }
      } catch (error) {
        // Failed to fetch user profile
      }
    };

    fetchUserProfile();
  }, [currentUser?.uid]);

  useEffect(() => {
    if (params.selectedMembers) {
      try {
        const newMembers = JSON.parse(params.selectedMembers as string);
        setSelectedMembers(newMembers);
      } catch (error) {
        // Failed to parse selectedMembers
      }
    }

    if (params.groupName && typeof params.groupName === "string") {
      setGroupDescription(params.groupName as string);
    }
  }, [params.selectedMembers]);

  const handleAddMembers = () => {
    router.push({
      pathname: "/groups/select-members",
      params: {
        alreadySelected: JSON.stringify(selectedMembers.map((m) => m.uid)),
        groupName: groupDescription,
      },
    });
  };

  const removeMember = (userId: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.uid !== userId));
  };

  const handleCreateGroup = async () => {
    if (!groupDescription.trim()) {
      Alert.alert("Error", "Please enter a group description");
      return;
    }

    if (selectedMembers.length === 0) {
      Alert.alert("Error", "Please add at least one member");
      return;
    }

    setIsCreating(true);

    try {
      const memberIds = selectedMembers.map((m) => m.uid);
      const groupName = groupDescription.trim();
      
      const conversationId = await dispatch(
        createGroupConversation({
          groupName,
          memberIds,
          groupPhoto: undefined,
        })
      ).unwrap();

      // Clear inputs after successful creation
      setGroupDescription("");
      setSelectedMembers([]);

      // Navigate to the new group conversation
      router.push({
        pathname: "/chat/conversation",
        params: {
          conversationId,
          type: "group",
          groupName,
          groupPhoto: "",
          memberIds: memberIds.join(","),
        },
      });
    } catch (error) {
      Alert.alert("Error", "Failed to create group. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return {
    groupDescription,
    setGroupDescription,
    selectedMembers,
    tags,
    userProfile,
    currentUser,
    isCreating,
    handleAddMembers,
    removeMember,
    handleCreateGroup,
  };
};

