import  {configureStore} from '@reduxjs/toolkit';
import authSlice from './slices/authSlice'
import contactSlice from "./slices/contactSlice"
// import chatSlice from './slices/chatSlice'
import chatPreviewSlice from './slices/chatPreviewsSlice';
import messagesSlice from './slices/messagesSlice'
export const store = configureStore({
      reducer:{
            auth: authSlice,
            contacts: contactSlice,
            // chats: chatSlice,
            chatPreview : chatPreviewSlice,
            messages : messagesSlice

      }
})

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch