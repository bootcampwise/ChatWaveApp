import UiButton from "@/components/ui/UIButton";
import { Colors, Fonts } from "@/constants/Color";
import { useCreateGroup } from "@/hooks/screens/useCreateGroup";
import { useRouter } from "expo-router";
import React from "react";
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
  const {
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
  } = useCreateGroup();

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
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
    backgroundColor: Colors.white,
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
    width:18,
    height: 18,
    tintColor: Colors.text,
    resizeMode: "contain",
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "600",
    color: Colors.text,
    fontFamily: Fonts.body,
    textAlign: "center",
    marginRight: 40, // Balance the back button
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.textMuted,
    fontFamily: Fonts.body,
    marginBottom: 12,
  },
  descriptionInput: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "500",
    color: Colors.text,
    fontFamily: Fonts.body,
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    width: "100%",
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tag: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    height: 38,
    justifyContent: "center",
  },
  tagText: {
    fontSize: 14,
    lineHeight: 16,
    fontWeight: "500",
    color: Colors.textMuted,
    fontFamily: Fonts.body,
  },
  adminCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    paddingVertical: 8,
  },
  adminPhoto: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginRight: 12,
    backgroundColor: Colors.surface,
  },
  adminInfo: {
    flex: 1,
  },
  adminName: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "600",
    color: Colors.text,
    fontFamily: Fonts.body,
    marginBottom: 4,
  },
  adminLabel: {
    fontSize: 13,
    lineHeight: 16,
    color: Colors.textMuted,
    fontFamily: Fonts.bodyAlt,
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
    borderColor: Colors.border,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  addMemberIcon: {
    fontSize: 24,
    color: Colors.primary,
    fontWeight: "700",
    fontFamily: Fonts.body,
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
    backgroundColor: Colors.surface,
  },
  removeMemberButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  removeMemberIcon: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceAlt,
    alignItems: 'stretch',
  },
});
