import type { TableDisplayStorage } from "@phouse/ui";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

/** Browsers use the package's own storage, which answers before the first draw. */
export const displayStorage: TableDisplayStorage | undefined =
  Platform.OS === "web" ? undefined : AsyncStorage;
