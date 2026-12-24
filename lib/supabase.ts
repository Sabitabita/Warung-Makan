import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const isServer = typeof window === "undefined";
const memoryStorage = new Map<string, string>();

const expoAuthStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (isServer) return memoryStorage.get(key) ?? null;
    if (Platform.OS === "web") {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return memoryStorage.get(key) ?? null;
      }
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (isServer) {
      memoryStorage.set(key, value);
      return;
    }
    if (Platform.OS === "web") {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch {
        memoryStorage.set(key, value);
        return;
      }
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (isServer) {
      memoryStorage.delete(key);
      return;
    }
    if (Platform.OS === "web") {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch {
        memoryStorage.delete(key);
        return;
      }
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? "",
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  {
    auth: {
      storage: expoAuthStorage,
      autoRefreshToken: !isServer,
      persistSession: !isServer,
      detectSessionInUrl: false,
    },
  },
);