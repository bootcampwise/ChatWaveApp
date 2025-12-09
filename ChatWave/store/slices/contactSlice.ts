import { db } from "@/firebase/firebase";
import { ContactState, ContactUser } from "@/types";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAuth } from "firebase/auth";
import { Timestamp, collection, getDocs, limit, orderBy, query } from "firebase/firestore";

const initialState: ContactState ={
    list: [],
    filteredList:[],
    searchQuery:"",
    isLoading:false
}


// thunk
const toSerializableContact = (docData: any, uid: string): ContactUser => {
  const normalizeTimestamp = (value: any) => {
    if (value instanceof Timestamp) return value.toDate().toISOString();
    if (value?.toDate) return value.toDate().toISOString();
    return value ?? null;
  };

  return {
    ...docData,
    uid,
    createdAt: normalizeTimestamp(docData.createdAt),
    updatedAt: normalizeTimestamp(docData.updatedAt),
  } as ContactUser;
};

export const fetchContacts = createAsyncThunk("contact/fetch", async (_ ,{rejectWithValue}) => {
    try {          
    const snapshot = await getDocs(
      query(collection(db, "users"), limit(100), orderBy("userName"))
    );
    const currentUid = getAuth().currentUser?.uid;

    const users: ContactUser[] = snapshot.docs
    .map(doc => toSerializableContact(doc.data(), doc.id))
    .filter(user => user.uid !== currentUid); // apne aap ko hatao
    return users;
    } catch (error) {
        return rejectWithValue(error instanceof Error ? error.message :
            "Error in the fetchCurrent User"
        )
    }
});

const contactSlice = createSlice({
    name:'contacts',
    initialState,
    reducers:{
        // for searching the user 
         searchQuery: (state , action)=>{
            state.searchQuery = action.payload;
            // agar kuch nhi search kia to sb jo list m pre h wohi filterd list me
            if(action.payload === ""){
                state.filteredList = state.list
            }else{
                // filter those based on the nmae
                state.filteredList = state.list.filter(user =>
                   user.userName.toLowerCase().includes(action.payload.toLowerCase())
                )
        }
    },

    },
    extraReducers:(builder)=>{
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

    }
})


export const {searchQuery} = contactSlice.actions;
export default contactSlice.reducer