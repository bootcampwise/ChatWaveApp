import { db } from "@/firebase/firebase";
import { ContactState, ContactUser } from "@/types";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAuth } from "firebase/auth";
import {
  DocumentData,
  Timestamp,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";

const initialState: ContactState = {
  list: [],
  filteredList: [],
  searchQuery: "",
  isLoading: false,
};

const toSerializableContact = (
  docData: DocumentData,
  uid: string
): ContactUser => {
  const normalizeTimestamp = (value: unknown) => {
    if (value instanceof Timestamp) return value.toDate().toISOString();
    if (
      value &&
      typeof value === "object" &&
      "toDate" in value &&
      typeof (value as { toDate: () => Date }).toDate === "function"
    ) {
      return (value as { toDate: () => Date }).toDate().toISOString();
    }
    return value ?? null;
  };

  return {
    uid,
    userName: (docData.userName as string) || "",
    email: (docData.email as string) || "",
    photoURL: (docData.photoURL as string | null) || null,
    bio: (docData.bio as string | undefined) || undefined,
  };
};

export const fetchContacts = createAsyncThunk(
  "contact/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const snapshot = await getDocs(
        query(collection(db, "users"), limit(100), orderBy("userName"))
      );
      const currentUid = getAuth().currentUser?.uid;

      const users: ContactUser[] = snapshot.docs
        .map((doc) => toSerializableContact(doc.data(), doc.id))
        .filter((user) => user.uid !== currentUid);
      return users;
    } catch (error) {
      return rejectWithValue(
        error instanceof Error
          ? error.message
          : "Error in the fetchCurrent User"
      );
    }
  }
);

const contactSlice = createSlice({
  name: "contacts",
  initialState,
  reducers: {
    searchQuery: (state, action) => {
      state.searchQuery = action.payload;
      const trimmedSearch = action.payload.trim();

      if (trimmedSearch === "") {
        state.filteredList = state.list;
      } else {
        state.filteredList = state.list.filter((user) =>
          user.userName.toLowerCase().includes(trimmedSearch.toLowerCase())
        );
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchContacts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchContacts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.list = action.payload;
        state.filteredList = action.payload;
      })
      .addCase(fetchContacts.rejected, (state) => {
        state.isLoading = false;
      });
  },
});

export const { searchQuery } = contactSlice.actions;
export default contactSlice.reducer;
