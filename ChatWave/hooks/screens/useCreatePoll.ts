import { useAppDispatch } from "@/hooks/redux";
import { sendPoll } from "@/store/slices/messagesSlice";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";

export const useCreatePoll = () => {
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
      Alert.alert("Error", "Failed to create poll. Please try again.");
    }
  };

  return {
    question,
    setQuestion,
    options,
    addOption,
    updateOption,
    removeOption,
    handleCreate,
  };
};

