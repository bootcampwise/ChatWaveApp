import { Colors, Fonts } from "@/constants/Color";
import { useHelp } from "@/hooks/screens/useHelp";
import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Help() {
  const {
    sections,
    expandedSection,
    expandedItem,
    toggleSection,
    toggleItem,
    handleBack,
  } = useHelp();

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.headerSafeArea}>
      <View style={styles.header}>
        <TouchableOpacity
            onPress={handleBack}
          style={styles.backButton}
        >
            <Image
              source={require("../assets/images/arrow.png")}
              style={styles.backIcon}
            />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
          <View style={styles.headerSpacer} />
      </View>
      </SafeAreaView>

      <View style={styles.whiteCard}>
      <ScrollView
          showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection(section.id)}
              activeOpacity={0.7}
            >
              <Text style={styles.sectionTitle}>{section.title}</Text>
                <Image
                  source={require("../assets/images/arrow.png")}
                  style={[
                    styles.arrowIcon,
                    expandedSection === section.id && styles.arrowIconRotated,
                  ]}
              />
            </TouchableOpacity>

            {expandedSection === section.id && (
              <View style={styles.itemsContainer}>
                {section.items.map((item) => (
                  <View key={item.id} style={styles.item}>
                    <TouchableOpacity
                      style={styles.itemHeader}
                      onPress={() => toggleItem(item.id)}
                      activeOpacity={0.7}
                    >
                        <Text style={styles.itemQuestion}>
                          {item.question}
                        </Text>
                        <Text style={styles.expandIcon}>
                          {expandedItem === item.id ? "−" : "+"}
                        </Text>
                    </TouchableOpacity>

                    {expandedItem === item.id && (
                      <View style={styles.answerContainer}>
                        <Text style={styles.itemAnswer}>{item.answer}</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  headerSafeArea: {
    backgroundColor: Colors.black,
  },
  header: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
    height: 135,
    position: "relative",
  },
  backButton: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 10,
    width: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    width: 20,
    height: 20,
    tintColor: Colors.white,
    resizeMode: "contain",
  },
  headerTitle: {
    fontSize: 20,
    lineHeight: 24,
    fontFamily: Fonts.subheading,
    fontWeight: "500",
    color: Colors.white,
    textAlign: "center",
  },
  headerSpacer: {
    width: 50,
  },
  whiteCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    overflow: "hidden",
    marginTop: -20,
  },
  scrollContent: {
    paddingTop: 32,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 16,
    backgroundColor: Colors.white,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: Colors.surface,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: Fonts.subheading,
    fontWeight: "500",
    color: Colors.text,
    lineHeight: 20,
  },
  arrowIcon: {
    width: 16,
    height: 16,
    tintColor: Colors.textMuted,
    resizeMode: "contain",
  },
  arrowIconRotated: {
    transform: [{ rotate: "180deg" }],
  },
  itemsContainer: {
    paddingVertical: 8,
  },
  item: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  itemQuestion: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.body,
    fontWeight: "400",
    color: Colors.text,
    marginRight: 12,
    lineHeight: 20,
  },
  expandIcon: {
    fontSize: 20,
    color: Colors.primary,
    fontWeight: "600",
    width: 24,
    textAlign: "center",
  },
  answerContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  itemAnswer: {
    fontSize: 14,
    fontFamily: Fonts.body,
    lineHeight: 22,
    color: Colors.textMuted,
  },
});
