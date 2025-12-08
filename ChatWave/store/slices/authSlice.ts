import { db } from "@/firebase/firebase";
import { removeTokenFromFirestore } from "@/utils/notifications";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

// Types
export interface User {
  uid: string;
  userName: string;
  email: string;
  photoURL?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  createdAt?: any;
}

interface AuthState {
  isLoading: boolean;
  isError: boolean;
  isLoggedIn: boolean;
  user: User | null;
  errorMessage: string | null;
}

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  confirmPassword: string;
  userName: string;
}


// Initial State
const initialState: AuthState = {
  isLoading: false,
  isError: false,
  isLoggedIn: false,
  user: null,
  errorMessage: null,
};

// Thunks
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

      // Save user profile to Firestore
      const userProfile = {
        uid: firebaseUser.uid,
        userName: userData.userName,
        email: userData.email,
        photoURL: null,
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "users", firebaseUser.uid), userProfile);
      console.log("data  in register reducer" , userProfile)
      return userProfile; // This goes to Redux state
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to register")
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
      console.log("data in firebase user of login" , firebaseUser)

      // Fetch full profile from Firestore
      const docRef = doc(db, "users", firebaseUser.uid);
      const docSnap = await getDoc(docRef);
      console.log("docsnap in login reducer " , docSnap)
      if (!docSnap.exists()) {
        throw new Error("User profile not found");
      }

      return docSnap.data() as User;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to login");
    }
  }
);



export const doLogout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      // Remove push token from Firestore before signing out
      // This prevents notifications from being sent to the old user's device
      try {
        await removeTokenFromFirestore();
        console.log("[Auth] Push token removed before logout");
      } catch (tokenError) {
        console.warn("[Auth] Error removing push token during logout:", tokenError);
        // Continue with logout even if token removal fails
      }

      const auth = getAuth();
      await signOut(auth);
      return true;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message :  "Failed to logout");
    }
  }
);

export interface UpdateProfileData {
  userName?: string;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
}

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

      // Update Firestore
      const userRef = doc(db, "users", userId);
      await setDoc(userRef, profileData, { merge: true });

      // Fetch updated user data
      const userDoc = await getDoc(userRef);
      if (!userDoc.exists()) {
        throw new Error("User not found after update");
      }

      const updatedUser = userDoc.data() as User;
      return updatedUser;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to update profile");
    }
  }
);

// Slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.isError = false;
      state.errorMessage = null;
    },
    setUser: (state, action ) => {
        console.log("user in setUser action", action.payload)
      state.user = action.payload;
      state.isLoggedIn = !!action.payload;
      state.isLoading = false;
    },
  },
  extraReducers: (builder) => {
    // Register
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

    // Login
    builder.addCase(doLogin.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
    });
    builder.addCase(doLogin.fulfilled, (state, action ) => {
      state.isLoading = false;
      state.isLoggedIn = true;
      state.user = action.payload;
    });
    builder.addCase(doLogin.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.errorMessage = action.payload as string;
    });

    // Logout
    builder.addCase(doLogout.fulfilled, (state) => {
      state.isLoggedIn = false;
      state.user = null;
      state.isLoading = false;
    });

    // Update Profile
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

export const { clearError , setUser } = authSlice.actions;
export default authSlice.reducer;