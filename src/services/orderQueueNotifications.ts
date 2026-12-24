import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export const WARUNG_CHANNEL_ID = "warung-tactical";

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(WARUNG_CHANNEL_ID, {
      name: "Notifikasi Operasional Warung",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      sound: "default",
    });
  }
}