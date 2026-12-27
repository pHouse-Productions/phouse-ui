/**
 * The loaded name of every font file, by family and weight. Phones find a font
 * only by this exact name, so the same names serve every platform.
 */
export const fontFaces = {
  newsreader: {
    400: "Newsreader_400Regular",
    500: "Newsreader_500Medium",
    600: "Newsreader_600SemiBold",
    700: "Newsreader_700Bold",
  },
  jakarta: {
    400: "PlusJakartaSans_400Regular",
    500: "PlusJakartaSans_500Medium",
    600: "PlusJakartaSans_600SemiBold",
    700: "PlusJakartaSans_700Bold",
  },
  jetbrains: {
    400: "JetBrainsMono_400Regular",
    500: "JetBrainsMono_500Medium",
    600: "JetBrainsMono_600SemiBold",
    700: "JetBrainsMono_700Bold",
  },
  nunito: {
    600: "Nunito_600SemiBold",
    700: "Nunito_700Bold",
    800: "Nunito_800ExtraBold",
  },
  fredoka: {
    500: "Fredoka_500Medium",
    600: "Fredoka_600SemiBold",
    700: "Fredoka_700Bold",
  },
  archivo: {
    500: "Archivo_500Medium",
    700: "Archivo_700Bold",
    900: "Archivo_900Black",
  },
  barlowCondensed: {
    600: "BarlowCondensed_600SemiBold",
    700: "BarlowCondensed_700Bold",
  },
} as const;

type Faces = typeof fontFaces;
export type FontName = {
  [Family in keyof Faces]: Faces[Family][keyof Faces[Family]];
}[keyof Faces];
