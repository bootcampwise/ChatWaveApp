import { db } from "@/firebase/firebase";
import { ContactState, ContactUser } from "@/types";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getAuth } from "firebase/auth";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";

const initialState: ContactState ={
    list: [],
    filteredList:[],
    searchQuery:"",
    isLoading:false
}


// thunk
export const fetchContacts = createAsyncThunk("contact/fetch", async (_ ,{rejectWithValue}) => {
    try {          
    const snapshot = await getDocs(
      query(collection(db, "users"), limit(100), orderBy("userName"))
    );
    const currentUid = getAuth().currentUser?.uid;

    const users: ContactUser[] = snapshot.docs
    .map(doc => ({ uid: doc.id, ...doc.data() } as ContactUser))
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