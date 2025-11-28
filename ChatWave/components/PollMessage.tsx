import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
    pollId: string;
    conversationId: string;
    question: string;
    isMine: boolean;
};

export default function PollMessage({
    pollId,
    conversationId,
    question,
    isMine,
}: Props) {
    const router = useRouter();

    const handlePress = () => {
        router.push({
            pathname: "/chat/poll-details",
            params: { conversationId, pollId, question }
        });
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            style={[styles.container, isMine ? styles.myPoll : styles.theirPoll]}
            activeOpacity={0.8}
        >
            <View style={styles.header}>
                <View style={[styles.iconContainer, !isMine && styles.iconContainerTheir]}>
                    <Ionicons name="stats-chart" size={20} color={isMine ? "#FFFFFF" : "#43116A"} />
                </View>
                <Text style={[styles.label, !isMine && styles.textTheir]}>Poll</Text>
            </View>

            <Text style={[styles.question, !isMine && styles.textTheir]} numberOfLines={2}>
                {question}
            </Text>

            <Text style={[styles.cta, !isMine && styles.ctaTheir]}>Tap to vote or view results</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 16,
        padding: 16,
        maxWidth: 280,
        marginBottom: 8,
        minWidth: 200,
    },
    myPoll: {
        backgroundColor: "#43116A", // Use brand color for my poll card
        alignSelf: "flex-end",
    },
    theirPoll: {
        backgroundColor: "#FFFFFF",
        alignSelf: "flex-start",
        borderWidth: 1,
        borderColor: "#E0E0E0",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 8,
    },
    iconContainer: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "rgba(255, 255, 255, 0.2)",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 8,
    },
    iconContainerTheir: {
        backgroundColor: "#F5EAFC",
    },
    label: {
        fontSize: 14,
        fontWeight: "600",
        color: "#FFFFFF", // For my poll
    },
    question: {
        fontSize: 16,
        fontWeight: "700",
        color: "#FFFFFF",
        marginBottom: 12,
        fontFamily: "Caros", // Keeping font family if available
    },
    textTheir: {
        color: "#000E08",
    },
    cta: {
        fontSize: 12,
        color: "rgba(255, 255, 255, 0.8)",
    },
    ctaTheir: {
        color: "#797C7B",
    },
});
