import { useAppDispatch, useAppSelector } from "@/hooks/redux";
import { fetchContacts } from "@/store/slices/contactSlice";
import { ContactUser } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";

export const useSelectMembers = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { list } = useAppSelector((state) => state.contacts);
  const params = useLocalSearchParams();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  // Parse already selected members from params
  useEffect(() => {
    if (params.alreadySelected) {
      try {
        const alreadySelectedIds = JSON.parse(params.alreadySelected as string);
        setSelectedIds(alreadySelectedIds);
      } catch (error) {
        // Failed to parse alreadySelected
      }
    }
  }, [params.alreadySelected]);

  // Fetch contacts if not already loaded
  useEffect(() => {
    if (list.length === 0) {
      dispatch(fetchContacts());
    }
  }, [dispatch, list.length]);

  // Filter contacts by search text
  const filteredList = useMemo(() => {
    if (!searchText) return list;
    return list.filter((user) =>
      user.userName.toLowerCase().includes(searchText.toLowerCase())
    );
  }, [list, searchText]);

  // Group contacts A-Z for section list
  const sections = useMemo(() => {
    const groups: Record<string, ContactUser[]> = {};
    filteredList.forEach((user) => {
      const letter = user.userName.charAt(0).toUpperCase();
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(user);
    });
    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [filteredList]);

  // Toggle member selection
  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  // Return selected members to Create Group screen
  const handleDone = () => {
    const selectedMembers = list.filter((u) => selectedIds.includes(u.uid));
    router.push({
      pathname: "/groups/create",
      params: {
        selectedMembers: JSON.stringify(selectedMembers),
      },
    });
  };

  return {
    list,
    selectedIds,
    searchText,
    setSearchText,
    showSearch,
    setShowSearch,
    sections,
    toggleSelect,
    handleDone,
  };
};

