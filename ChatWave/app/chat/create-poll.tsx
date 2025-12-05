import { useAppDispatch } from "@/hooks/redux";
import { sendPoll } from "@/store/slices/messagesSlice";
import { Cairo_600SemiBold, useFonts } from '@expo-google-fonts/cairo';
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
    Alert,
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


    const fontLoaded = useFonts({
        Cairo_600SemiBold
    })

    if(!fontLoaded){
        return null
    }
    const router = useRouter();
    const dispatch = useAppDispatch();
    const { conversationId } = useLocalSearchParams<{ conversationId: string }>();

    const [question, setQuestion] = useState("");
    const [options, setOptions] = useState(["", ""]);

    const addOption = () => {
        if (options.length < 10) {
            setOptions([...options, ""]);
        }
    };

    const updateOption = (index: number, value: string) => {
        const newOptions = [...options];
        newOptions[index] = value;
        setOptions(newOptions);
    };

    const removeOption = (index: number) => {
        if (options.length > 2) {
            setOptions(options.filter((_, i) => i !== index));
        }
    };

    const handleCreate = async () => {
        const validOptions = options.filter((opt) => opt.trim() !== "");

        if (!question.trim()) {
            Alert.alert("Question required", "Please enter a question");
            return;
        }

        if (validOptions.length < 2) {
            Alert.alert("Minimum 2 options", "Please add at least 2 options");
            return;
        }

        if (!conversationId) {
            Alert.alert("Error", "Conversation ID not found");
            return;
        }

        try {
            await dispatch(
                sendPoll({
                    conversationId,
                    question: question.trim(),
                    options: validOptions,
                })
            ).unwrap();

            // Navigate back to conversation
            router.back();
        } catch (error) {
            console.error("Failed to create poll:", error);
            Alert.alert("Error", "Failed to create poll. Please try again.");
        }
    };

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
                    placeholderTextColor="#999"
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
                            placeholderTextColor="#aaa"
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
                        <Ionicons name="add-circle-outline" size={20} color="#43116A" />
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
//         // backgroundColor: "#FFFFFF",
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
        backgroundColor: "#FFFFFF",
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        position: "absolute",
        right: 24,
    },
    closeIcon: {
        width: 12,
        height: 12,
        tintColor: "#000E08",
        resizeMode: "contain",
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#000E08",
        fontFamily: "Caros",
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
        color: "#000E08",
        marginBottom: 12,
        fontFamily: "Caros",
    },
    questionInput: {
        fontSize: 24,
        fontWeight: "700",
        color: "#000E08",
        marginBottom: 32,
        minHeight: 80,
        textAlignVertical: "top",
        fontFamily: "Caros",
    },
    optionContainer: {
        flexDirection: "row", 
        alignItems: "center",
        marginBottom: 10,
        backgroundColor: "white",
        borderRadius: 16,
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
        fontSize: 18,
        paddingVertical: 14, 
        paddingHorizontal: 16,
        minHeight: 50,
        backgroundColor:"transparent",
        borderRadius: 16,
        color: "#000E08",
        fontFamily: "Circular Std",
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
        tintColor: "#999",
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
        color: "#43116A",
        fontSize: 16,
        fontWeight: "500",
        fontFamily: "Circular Std",
    },
    footer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    createButton: {
        backgroundColor: "#43116A",
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: "center",
        justifyContent: "center",
    },
    createButtonDisabled: {
        backgroundColor: "#CCC",
    },
    createButtonText: {
        color: "#FFFFFF",
        fontSize: 16,
        fontWeight: "700",
        fontFamily: "Caros",
    },
});