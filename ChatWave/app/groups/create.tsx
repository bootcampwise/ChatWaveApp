import UiButton from "@/components/ui/UIButton";
import { auth, db } from "@/firebase/firebase";
import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { createGroupConversation } from "@/store/slices/chatPreviewsSlice";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreateGroup() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const params = useLocalSearchParams();
  const { list: contacts } = useAppSelector((state) => state.contacts);
  const currentUser = auth.currentUser;

  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<any[]>([]);
  const [tags] = useState(["Group work", "Team relationship"]);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Fetch current user profile from Firestore users collection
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
        console.error("Failed to fetch user profile:", error);
      }
    };

    fetchUserProfile();
  }, [currentUser?.uid]);

  // Listen for returned selected members from select-members screen
  useEffect(() => {
    if (params.selectedMembers) {
      try {
        const newMembers = JSON.parse(params.selectedMembers as string);
        setSelectedMembers(newMembers);
      } catch (error) {
        console.error("Failed to parse selectedMembers:", error);
      }
    }
  }, [params.selectedMembers]);

  // Navigate to select members screen
  const handleAddMembers = () => {
    router.push({
      pathname: "/groups/select-members",
      params: {
        alreadySelected: JSON.stringify(selectedMembers.map((m) => m.uid)),
      },
    });
  };

  // Remove member
  const removeMember = (userId: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.uid !== userId));
  };

  // Create group handler
  const handleCreateGroup = async () => {
    if (!groupDescription.trim()) {
      alert("Please enter a group description");
      return;
    }

    if (selectedMembers.length === 0) {
      alert("Please add at least one member");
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
      console.error("Failed to create group:", error);
      alert("Failed to create group. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Image
              source={require("../../assets/images/arrow.png")}
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Group</Text>
        </View>

        {/* Group Description Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Group Description</Text>
          <TextInput
            style={styles.descriptionInput}
            placeholder="Make Group for Team Work"
            placeholderTextColor="#999"
            value={groupDescription}
            onChangeText={setGroupDescription}
            multiline
            maxLength={100}
          />
          
          {/* Tags */}
          <View style={styles.tagsContainer}>
            {tags.map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Group Admin Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Group Admin</Text>
          <View style={styles.adminCard}>
            <Image
              source={{
                uri: userProfile?.photoURL || currentUser?.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(userProfile?.userName || currentUser?.displayName || 'You')}&size=120&background=8B4EFF&color=fff`,
              }}
              style={styles.adminPhoto}
            />
            <View style={styles.adminInfo}>
              <Text style={styles.adminName}>
                {userProfile?.userName || currentUser?.displayName}
              </Text>
              <Text style={styles.adminLabel}>Group Admin</Text>
            </View>
          </View>
        </View>

        {/* Invited Members Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Invited Members</Text>
          <View style={styles.membersGrid}>
            {/* Selected Members */}
            {selectedMembers.map((member, index) => (
              <View key={index} style={styles.memberItem}>
                <Image
                  source={{
                    uri: member.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.userName || 'User')}&size=120&background=8B4EFF&color=fff`,
                  }}
                  style={styles.memberPhoto}
                />
                <TouchableOpacity
                  style={styles.removeMemberButton}
                  onPress={() => removeMember(member.uid)}
                >
                  <Text style={styles.removeMemberIcon}>×</Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* Add Member Button */}
            <TouchableOpacity
              style={styles.addMemberButton}
              onPress={handleAddMembers}
            >
              <View style={styles.addMemberCircle}>
                <Text style={styles.addMemberIcon}>+</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Create Button */}
      <View style={styles.footer}>
        <UiButton
          title="Create"
          onPress={handleCreateGroup}
          disabled={!groupDescription.trim() || selectedMembers.length === 0 || isCreating}
          loading={isCreating}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 24,
    height: 24,
    tintColor: "#000",
    resizeMode: "contain",
   
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500", // Medium
    color: "#000E08",
    fontFamily: "Caros",
    textAlign: "center",
    marginRight: 40, // Balance the back button
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "500", // Medium
    color: "#797C7B",
    fontFamily: "Caros",
    marginBottom: 12,
  },
  descriptionInput: {
    fontSize: 40,
    lineHeight: 50,
    fontWeight: "500", // Medium
    color: "#000E08",
    fontFamily: "Caros",
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: 16,
    width: 295,
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    backgroundColor: "#DCC6EC", // Light purple
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    height: 38,
    justifyContent: "center",
  },
  tagText: {
    fontSize: 14,
    lineHeight: 14,
    fontWeight: "400", // Book/Regular roughly
    color: "#000E08",
    fontFamily: "Circular Std",
  },
  adminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingVertical: 8,
  },
  adminPhoto: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
  },
  adminInfo: {
    flex: 1,
  },
  adminName: {
    fontSize: 16,
    lineHeight: 16,
    fontWeight: "500", // Medium
    color: "#000E08",
    fontFamily: "Caros",
    marginBottom: 4,
  },
  adminLabel: {
    fontSize: 13,
    color: "#797C7B",
    fontFamily: "Caros",
  },
  membersGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 8,
    width: 328,
  },
  addMemberButton: {
    width: 64,
    height: 64,
  },
  addMemberCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#ddd",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  addMemberIcon: {
    fontSize: 28,
    color: "#797C7B",
    fontWeight: "300",
  },
  memberItem: {
    position: "relative",
    width: 64,
    height: 64,
  },
  memberPhoto: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  removeMemberButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  removeMemberIcon: {
    color: "#000",
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: "#fff",
    alignItems: 'center',
  },
});
