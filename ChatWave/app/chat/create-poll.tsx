import { Colors, Fonts } from "@/constants/Color";
import { useCreatePoll } from "@/hooks/screens/useCreatePoll";
import { Ionicons } from "@expo/vector-icons";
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

export default function CreatePollPage() {
    const router = useRouter();
    const {
        question,
        setQuestion,
        options,
        addOption,
        updateOption,
        removeOption,
        handleCreate,
    } = useCreatePoll();

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Create Poll</Text>
                <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
                    <Image
                        source={require("../../assets/images/cross.png")}
                        style={styles.closeIcon}
                    />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <TextInput
                    style={styles.questionInput}
                    placeholder="What would you like to ask?"
                    placeholderTextColor={Colors.textMuted}
                    value={question}
                    onChangeText={setQuestion}
                    multiline
                    maxLength={200}
                />

                {/* Options Section */}
                {options.map((opt, index) => (
                    <View key={index} style={styles.optionContainer}>
                        <TextInput
                            style={styles.optionInput}
                            placeholder={`Option ${index + 1}`}
                            placeholderTextColor={Colors.textMuted}
                            value={opt}
                            onChangeText={(text) => updateOption(index, text)}
                            maxLength={100}
                        />
                        {options.length > 2 && (
                            <TouchableOpacity onPress={() => removeOption(index)} style={styles.removeButton}>
                                <Image
                                    source={require("../../assets/images/cross.png")}
                                    style={styles.removeIcon}
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                ))}

                {/* Add Option Button */}
                {options.length < 10 && (
                    <TouchableOpacity style={styles.addButton} onPress={addOption}>
                        <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                        <Text style={styles.addText}>Add option</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>

            {/* Create Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={[
                        styles.createButton,
                        (!question.trim() || options.filter((o) => o.trim()).length < 2) &&
                        styles.createButtonDisabled,
                    ]}
                    onPress={handleCreate}
                    disabled={!question.trim() || options.filter((o) => o.trim()).length < 2}
                >
                    <Text style={styles.createButtonText}>Create Poll</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.white,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 24,
        paddingVertical: 22,
        position: "relative",
    },
    closeButton: {
        width: 44,
        height: 44,
        backgroundColor: Colors.white,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        position: "absolute",
        right: 24,
    },
    closeIcon: {
        width: 12,
        height: 12,
        tintColor: Colors.text,
        resizeMode: "contain",
    },
    headerTitle: {
        fontSize: 20,
        lineHeight: 24,
        fontWeight: "500",
        color: Colors.text,
        fontFamily: Fonts.body,
        textAlign: "center",
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: Colors.text,
        marginBottom: 12,
        fontFamily: Fonts.subheading,
    },
    questionInput: {
        fontSize: 20,
        lineHeight: 24,
        fontWeight: "500",
        color: Colors.text,
        marginBottom: 24,
        minHeight: 80,
        textAlignVertical: "top",
        fontFamily: Fonts.body,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: Colors.white,
      },
    optionContainer: {
        flexDirection: "row", 
        alignItems: "center",
        marginBottom: 10,
        backgroundColor: Colors.white,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
        paddingVertical: 4,
    },
    radioCircle: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: "#D0D0D0",
        marginRight: 12,
    },
    optionInput: {
        flex: 1,
        fontSize: 16,
        lineHeight: 20,
        paddingVertical: 12, 
        paddingHorizontal: 16,
        minHeight: 50,
        backgroundColor: "transparent",
        color: Colors.text,
        fontFamily: Fonts.body,
    },
    removeButton: {
        padding: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 4, 
    },
    removeIcon: {
        width: 12,
        height: 12,
        tintColor: Colors.textMuted,
        resizeMode: "contain",
    },
    addButton: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 12,
        marginTop: 8,
    },
    addText: {
        marginLeft: 8,
        color: Colors.primary,
        fontSize: 16,
        fontWeight: "500",
        fontFamily: Fonts.body,
    },
    footer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    createButton: {
        backgroundColor: Colors.primary,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    createButtonDisabled: {
        backgroundColor: "#CCC",
    },
    createButtonText: {
        color: Colors.white,
        fontSize: 16,
        fontWeight: "700",
        fontFamily: Fonts.body,
    },
});