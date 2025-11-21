// import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
// import { auth, db } from "@/firebase/firebase";
// import {
//   collection,
//   doc,
//   getDoc,
//   onSnapshot,
//   query,
//   serverTimestamp,
//   setDoc,
//   updateDoc,
//   where,
// } from "firebase/firestore";

// interface PreviewUser {
//   name: string;
//   photoURL: string;

// }

// interface Chat {
//   chatId: string;
//   participants: string[];
//   lastMessage?: string;
//   lastMessageTime?: Date;
//   lastMessageBy?: string;
//   preview: Record<string, PreviewUser>;
//   unreadCount: Record<string, number>;
//   createdAt?: Date;
// }

// interface ChatState {
//   chats: Chat[];
//   currentChatId: string | null;
//   loading: boolean;
// }

// const initialState: ChatState = {
//   chats: [],
//   currentChatId: null,
//   loading: false,
// };

// // START CHAT 
// export const startChat = createAsyncThunk(
//   "chat/startChat",
//   async (otherUserId: string, { rejectWithValue }) => {
//     try {
//       const currentUser = auth.currentUser;
//       if (!currentUser) throw new Error("Not logged in");

//       const chatId = [currentUser.uid , otherUserId].sort().join("_");
//       const chatRef = doc(db, "chats", chatId);
//       const chatSnap = await getDoc(chatRef);

//       // get the other user data 
//       const otherUserDoc = await getDoc(doc(db, "users", otherUserId));
//       const otherUserData = otherUserDoc.data();
//       console.log("otherUserData in the startChat actions" , otherUserData);

//       if (!chatSnap.exists()) {
//         await setDoc(chatRef, {
//           chatId,
//           participants: [currentUser.uid, otherUserId],
//           createdAt: serverTimestamp(),
//           lastMessage: "Chat started",
//           lastMessageTime: serverTimestamp(),
//           lastMessageBy: currentUser.uid,
//           preview: {
//             [currentUser.uid]: {
//               name: currentUser.displayName ,
//               photoURL: currentUser.photoURL,
//             },
//             [otherUserId]: {
//               name: otherUserData?.userName ,
//               photoURL: otherUserData?.photoURL ,
//             },
//           },
//           unreadCount: {
//             [currentUser.uid]: 0,
//             [otherUserId]: 0,
//           },
//         });
//       }

//       return chatId;
//     } catch (error: any) {
//       return rejectWithValue(error.message);
//     }
//   }
// );

// // LISTEN TO CHATS — REAL TIME
// export const listenToUserChats = createAsyncThunk(
//   "chat/listenToUserChats",
//   async (_, { dispatch }) => {
//     const currentUser = auth.currentUser;
//     if (!currentUser) return;

//     const q = query(
//       collection(db, "chats"),
//       where("participants", "array-contains", currentUser.uid)
//     );

//     const unsubscribe = onSnapshot(q, (snapshot) => {
//       const chats: Chat[] = [];
//       snapshot.forEach((doc) => {
//         chats.push({ chatId: doc.id, ...doc.data() } as Chat);
//       });
//       dispatch(setChats(chats));
//     });

//     return unsubscribe;
//   }
// );

// const chatSlice = createSlice({
//   name: "chat",
//   initialState,
//   reducers: {
//     setChats: (state, action) => {
//       state.chats = action.payload;
//     },
//     setCurrentChat: (state, action) => {
//       state.currentChatId = action.payload;
//     },
//     clearChats: (state) => {
//       state.chats = [];
//       state.currentChatId = null;
//     },
//   },
//   extraReducers: (builder) => {
//     builder.addCase(startChat.pending, (state) => {
//       state.loading = true;
//     });
//     builder.addCase(startChat.fulfilled, (state) => {
//       state.loading = false;
//     });
//   },
// });

// export const { setChats, setCurrentChat, clearChats } = chatSlice.actions;
// export default chatSlice.reducer;