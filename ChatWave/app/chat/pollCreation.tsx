import { useAppDispatch } from "@/hooks/redux";
import { sendPoll } from "@/store/slices/messagesSlice";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  conversationId: string;
};

export default function CreatePollModal({ visible, onClose, conversationId }: Props) {
  const dispatch = useAppDispatch();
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

  const send = async () => {
    const validOptions = options.filter(opt => opt.trim() !== "");
    if (!question.trim()) {
      Alert.alert("Question required", "Please enter a question");
      return;
    }
    if (validOptions.length < 2) {
      Alert.alert("Minimum 2 options", "Please add at least 2 options");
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

      // Reset and close on success
      setQuestion("");
      setOptions(["", ""]);
      onClose();
    } catch (error: any) {
      console.error("Failed to create poll:", error);
      Alert.alert("Error", error || "Failed to create poll. Please try again.");
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color="#999" />
            </TouchableOpacity>
            <Text style={styles.title}>Create Poll</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Question Input */}
          <TextInput
            style={styles.questionInput}
            placeholder="Ask a question..."
            placeholderTextColor="#999"
            value={question}
            onChangeText={setQuestion}
            multiline
          />

          {/* Options List */}
          <ScrollView style={styles.optionsContainer}>
            {options.map((opt, index) => (
              <View key={index} style={styles.optionRow}>
                <View style={styles.radioCircle} />
                <TextInput
                  style={styles.optionInput}
                  placeholder={`Option ${index + 1}`}
                  placeholderTextColor="#aaa"
                  value={opt}
                  onChangeText={(text) => updateOption(index, text)}
                />
                {options.length > 2 && (
                  <TouchableOpacity onPress={() => removeOption(index)}>
                    <Ionicons name="close-circle" size={24} color="#ddd" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {options.length < 10 && (
              <TouchableOpacity style={styles.addButton} onPress={addOption}>
                <Ionicons name="add-circle-outline" size={20} color="#888" />
                <Text style={styles.addText}>Add option</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          {/* Send Button */}
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!question.trim() || options.filter(o => o.trim()).length < 2) && styles.sendButtonDisabled,
            ]}
            onPress={send}
            disabled={!question.trim() || options.filter(o => o.trim()).length < 2}
          >
            <Ionicons name="send" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modal: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
    paddingBottom: 30,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  questionInput: {
    fontSize: 28,
    fontWeight: "bold",
    padding: 20,
    paddingTop: 10,
    color: "#333",
  },
  optionsContainer: {
    paddingHorizontal: 20,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    backgroundColor: "#f5eafc",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ddd",
    marginRight: 12,
  },
  optionInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 14,
    color: "#333",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  addText: {
    marginLeft: 8,
    color: "#888",
    fontSize: 16,
  },
  sendButton: {
    position: "absolute",
    right: 15,
    bottom: 15,
    backgroundColor: "#9d4edd",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  sendButtonDisabled: {
    backgroundColor: "#ccc",
  },
});