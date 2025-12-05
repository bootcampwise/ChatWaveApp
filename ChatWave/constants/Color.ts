
interface ThemColors {
    title : string,
    text:string,
    background:string,
    uiBackground:string,
    navBackground: string,
    iconColor: string,
    iconColorFocused:string
}

interface color{
    primary: string,
    warning : string,
    light: ThemColors,
    dark: ThemColors
}

export const Colors : color={
    primary:"black",
    warning:"red",

    dark:{
    text:'#d4d4d4',
    title:'#fff',
    background :'#252231',
    uiBackground: "white",
    navBackground:'#201e2b',
    iconColor: "#9592a5",
    iconColorFocused: '#fff'

},
light :{
    text:'black',
    title:'gray',
    background :'white',
    uiBackground: "gray",
    navBackground:'#e8e7ef',
    iconColor: "#686477",
    iconColorFocused: '#201e2b'
}
}







      
// keytool -exportcert -alias androiddebugkey -keystore ~/.android/debug.keystore | openssl sha1 -binary | openssl base64


      
// keytool -exportcert -alias androiddebugkey -keystore "C:\Users\USERNAME\.android\debug.keystore" | "PATH_TO_OPENSSL_LIBRARY\bin\openssl" sha1 -binary | "PATH_TO_OPENSSL_LIBRARY\bin\openssl" base64
      
// Generating a Release Key Hash
// Android apps must be digitally signed with a release key before you can upload them to the store. To generate a hash of your release key, run the following command on Mac or Windows substituting your release key alias and the path to your keystore:
      
// keytool -exportcert -alias YOUR_RELEASE_KEY_ALIAS -keystore YOUR_RELEASE_KEY_PATH | openssl sha1 -binary | openssl base64
// Copy Code
// This will generate a 28-character string that you should copy and paste into the field below. Also, see the Android documentation for signing your apps.