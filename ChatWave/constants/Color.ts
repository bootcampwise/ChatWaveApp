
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
  heading: "Cairo_600SemiBold",
  subheading: "Cairo_500SemiBold",
  body: "Cairo_500Medium",
  bodyAlt: "Circular Std",
  title: "Caros",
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