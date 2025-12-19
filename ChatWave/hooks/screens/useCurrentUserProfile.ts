import { useAppSelector } from "@/hooks/redux";
import { UserData } from "@/types";
import { useMemo } from "react";

export const useCurrentUserProfile = () => {
  const user = useAppSelector((state) => state.auth.user);

  const userData: UserData | null = useMemo(() => {
    if (!user) return null;

    return {
      uid: user.uid,
      userName: user.userName || "Your Name",
      email: user.email || "No email",
      photoURL: user.photoURL || null,
      address: user.address || null,
      phoneNumber: user.phoneNumber || null,
      bio: user.bio || null,
    };
  }, [user]);

  const username = userData
    ? `@${userData.userName.toLowerCase().replace(/\s+/g, "")}`
    : "";

  return {
    userData,
    username,
    loading: false,
  };
};
