
// Centralized palette and typography
export const Colors = {
  primary: "#43116A",
  secondary: "#FFC746",
  background: "#FFFFFF",
  surface: "#F2F7FB",
  surfaceAlt: "#F5F5F5",
  bubbleAlt: "#E0D5EC",
  text: "#000E08",
  textMuted: "#797C7B",
  textOnPrimary: "#FFFFFF",
  border: "#EEFAF8",
  black: "#000000",
  white: "#FFFFFF",
  danger: "#E91E63",
};

export const Fonts = {
  heading: "Caros-Bold",
  subheading: "Caros-Medium",
  body: "Caros-Regular",
  bodyAlt: "Caros-Regular",
  title: "Caros-Bold",
};

// Avatar background colors per initial letter (fallback avatars)
export const AvatarLetterColors: Record<string, string> = {
  A: "#8B4EFF",
  B: "#FF8A65",
  C: "#26C6DA",
  D: "#66BB6A",
  E: "#EC407A",
  F: "#FFA726",
  G: "#5C6BC0",
  H: "#29B6F6",
  I: "#AB47BC",
  J: "#FF7043",
  K: "#42A5F5",
  L: "#26A69A",
  M: "#7E57C2",
  N: "#9CCC65",
  O: "#26C6DA",
  P: "#FFCA28",
  Q: "#8D6E63",
  R: "#26A69A",
  S: "#EF5350",
  T: "#7CB342",
  U: "#29B6F6",
  V: "#5C6BC0",
  W: "#AB47BC",
  X: "#26C6DA",
  Y: "#FFA726",
  Z: "#42A5F5",
};

export const getAvatarColorForLetter = (letter: string): string => {
  const key = letter?.trim()?.charAt(0)?.toUpperCase() || "";
  return AvatarLetterColors[key] || Colors.primary;
};

// Legacy light/dark structure kept for compatibility
interface ThemeColors {
  title: string;
  text: string;
  background: string;
  uiBackground: string;
  navBackground: string;
  iconColor: string;
  iconColorFocused: string;
}

interface Theme {
  primary: string;
  warning: string;
  light: ThemeColors;
  dark: ThemeColors;
}

export const ThemeColors: Theme = {
  primary: Colors.primary,
  warning: Colors.secondary,

  dark: {
    text: "#d4d4d4",
    title: Colors.white,
    background: "#252231",
    uiBackground: Colors.white,
    navBackground: "#201e2b",
    iconColor: "#9592a5",
    iconColorFocused: Colors.white,
  },
  light: {
    text: Colors.text,
    title: "gray",
    background: Colors.background,
    uiBackground: "gray",
    navBackground: "#e8e7ef",
    iconColor: "#686477",
    iconColorFocused: "#201e2b",
  },
};