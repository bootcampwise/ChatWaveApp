import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { useCallback } from "react";

interface User {
    userName: string,
    email:string,
   
}
interface authState  {
    isLoading?:boolean,
    isError?:boolean,
    isLoggedIn?:boolean,
    user:User
}

// loggedIn data types 
interface LogInData {
    email: string,
    password: string
}

// signin data types 
interface RegisterData {
    email: string,
    password: string,
    userName: string,
    confrimPassword: string
}



// extraReducer 
export const doRegister  = createAsyncThunk('/auth/register' , 
     async(userData:RegisterData , rejectWithValue )=>{
        try {
            const auth = getAuth();
            // create a new user in the firebase
            const userCrdientals = await createUserWithEmailAndPassword(auth ,userData.email , userData.password);
            const user = userCrdientals.user;

            // now save this data in the firestore database
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message :"Signup server Error";
           return rejectWithValue(errorMessage || "internal server Error" )
        }
     })

export const doLogin = createAsyncThunk('/auth/login' , 
     async(userData:LogInData , rejectWithValue )=>{
        try {
            const auth = getAuth();
            // logged the user in auth
            const userCrdientals = await signInWithEmailAndPassword(auth ,userData.email , userData.password);
            const user = userCrdientals.user;

            // now save this data in the firestore database
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message :"Signup server Error";
           return rejectWithValue(errorMessage || "internal server Error" )
        }
})


export const doLogout = createAsyncThunk('/auth/login' , 
     async(_ , rejectWithValue )=>{
        try {
            const auth = getAuth();
             await signOut(auth)
         
        
  
            // now save this data in the firestore database
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message :"Signup server Error";
           return rejectWithValue(errorMessage || "internal server Error" )
        }
})


// initial state 
 const initialState: authState = {
        isLoading: false,
        isError: false ,
        isLoggedIn:false,
        user:null
    }

 export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers:{
    setUserState:(state , actions)=>{

    }
  }
   
})

export const {setUserState} = authSlice.actions;
export default authSlice.reducer