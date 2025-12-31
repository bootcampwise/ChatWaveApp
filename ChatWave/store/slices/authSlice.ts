import { db } from "@/firebase/firebase";
import {
  AuthState,
  LoginData,
  RegisterData,
  UpdateProfileData,
  User,
} from "@/types";
import { removeTokenFromFirestore } from "@/utils/notifications";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { Timestamp, doc, getDoc, setDoc } from "firebase/firestore";

type FirestoreTimestamp =
  | Timestamp
  | { seconds: number; nanoseconds?: number }
  | string
  | null
  | undefined;

export const toIso = (value: FirestoreTimestamp): string | null | undefined => {
  if (!value) return value as null | undefined;
  if (typeof value === "string") return value;
  if (
    value instanceof Timestamp ||
    (value && typeof value === "object" && "toDate" in value)
  ) {
    return (value as Timestamp).toDate().toISOString();
  }
  if (
    typeof value === "object" &&
    "seconds" in value &&
    typeof value.seconds === "number"
  ) {
    const ms =
      value.seconds * 1000 + (value.nanoseconds ? value.nanoseconds / 1e6 : 0);
    return new Date(ms).toISOString();
  }
  return value as unknown as string;
};

const normalizeUser = (data: Record<string, unknown> | null): User | null => {
  if (!data) return null;
  return {
    ...data,
    createdAt: toIso(data.createdAt as FirestoreTimestamp),
    updatedAt: toIso(data.updatedAt as FirestoreTimestamp),
  } as unknown as User;
};

const initialState: AuthState = {
  isLoading: false,
  isError: false,
  isLoggedIn: false,
  user: null,
  errorMessage: null,
};

export const doRegister = createAsyncThunk(
  "auth/register",
  async (userData: RegisterData, { rejectWithValue }) => {
    try {
      if (userData.password !== userData.confirmPassword) {
        throw new Error("Passwords do not match");
      }

      const auth = getAuth();
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        userData.email,
        userData.password
      );
      const firebaseUser = userCredential.user;

      const userProfile = {
        uid: firebaseUser.uid,
        userName: userData.userName,
        email: userData.email,
        photoURL: null,
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "users", firebaseUser.uid), userProfile);
      return normalizeUser(userProfile);
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to register"
      );
    }
  }
);

export const doLogin = createAsyncThunk(
  "auth/login",
  async (userData: LoginData, { rejectWithValue }) => {
    try {
      const auth = getAuth();
      const userCredential = await signInWithEmailAndPassword(
        auth,
        userData.email,
        userData.password
      );
      const firebaseUser = userCredential.user;

      const docRef = doc(db, "users", firebaseUser.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        throw new Error("User profile not found");
      }

      return normalizeUser(docSnap.data());
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to login"
      );
    }
  }
);

export const doLogout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      try {
        await removeTokenFromFirestore();
      } catch (tokenError) {}

      const auth = getAuth();
      await signOut(auth);
      return true;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to logout"
      );
    }
  }
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (
    { userId, profileData }: { userId: string; profileData: UpdateProfileData },
    { rejectWithValue, getState }
  ) => {
    try {
      const auth = getAuth();
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.uid !== userId) {
        throw new Error("Unauthorized");
      }

      const userRef = doc(db, "users", userId);
      await setDoc(userRef, profileData, { merge: true });

      const userDoc = await getDoc(userRef);
      if (!userDoc.exists()) {
        throw new Error("User not found after update");
      }

      return normalizeUser(userDoc.data());
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : "Failed to update profile"
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.isError = false;
      state.errorMessage = null;
    },
    setUser: (state, action) => {
      state.user = normalizeUser(action.payload);
      state.isLoggedIn = !!action.payload;
      state.isLoading = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(doRegister.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
      state.errorMessage = null;
    });
    builder.addCase(doRegister.fulfilled, (state, action) => {
      state.isLoading = false;
      state.isLoggedIn = true;
      state.user = action.payload;
    });
    builder.addCase(doRegister.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.errorMessage = action.payload as string;
    });

    builder.addCase(doLogin.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
    });
    builder.addCase(doLogin.fulfilled, (state, action) => {
      state.isLoading = false;
      state.isLoggedIn = true;
      state.user = action.payload;
    });
    builder.addCase(doLogin.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.errorMessage = action.payload as string;
    });

    builder.addCase(doLogout.fulfilled, (state) => {
      state.isLoggedIn = false;
      state.user = null;
      state.isLoading = false;
    });

    builder.addCase(updateProfile.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
      state.errorMessage = null;
    });
    builder.addCase(updateProfile.fulfilled, (state, action) => {
      state.isLoading = false;
      state.user = action.payload;
      state.isError = false;
      state.errorMessage = null;
    });
    builder.addCase(updateProfile.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.errorMessage = action.payload as string;
    });
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
