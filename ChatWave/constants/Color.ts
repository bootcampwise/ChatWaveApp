
interface ThemColors {
    title : string,
    text:string,
    background:string,
    uiBackground:string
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
    uiBackground: "white"

},
light :{
    text:'black',
    title:'gray',
    background :'white',
    uiBackground: "gray"
}
}


