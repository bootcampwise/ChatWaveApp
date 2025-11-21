import  {configureStore} from '@reduxjs/toolkit';
import authSlice from './slices/authSlice'
import contactSlice from "./slices/contactSlice"


export const store = configureStore({
      reducer:{
            auth: authSlice,
            contacts: contactSlice
      }
})

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch