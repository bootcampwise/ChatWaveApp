import { createSlice } from "@reduxjs/toolkit";

// types 
interface ChatPreviw {
    chatId: string,
    otherUser :{
        uid:string,
        userName:string,
        photoURL: string
    },
    lastMessage: string ,
    lastMessageTime : Date | null,
    unreadCount : number
}


interface ChatListStatae{
    chat: ChatPreviw[],
    loading: boolean
}

const initialState : ChatListStatae ={
    chat:[],
    loading: false
}


const chatSlice = createSlice({
    name:"chatList",
    initialState,
    reducers:{

    },
    

})