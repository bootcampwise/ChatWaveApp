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
  const groupNameParam = typeof params.groupName === "string" ? params.groupName : "";

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);


  useEffect(() => {
    setSelectedIds([]);
  }, []);


  useEffect(() => {
    if (list.length === 0) {
      dispatch(fetchContacts());
    }
  }, [dispatch, list.length]);


  const filteredList = useMemo(() => {
    const trimmedSearch = searchText.trim();
    if (!trimmedSearch) return list;
    return list.filter((user) =>
      user.userName.toLowerCase().includes(trimmedSearch.toLowerCase())
    );
  }, [list, searchText]);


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


  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };


  const handleDone = () => {
    const selectedMembers = list.filter((u) => selectedIds.includes(u.uid));
    router.push({
      pathname: "/groups/create",
      params: {
        selectedMembers: JSON.stringify(selectedMembers),
        groupName: groupNameParam,
      },
    });
    setSelectedIds([]);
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

