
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


