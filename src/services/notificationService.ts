import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Alert, Platform } from "react-native";

export const WARUNG_CHANNEL_ID = "warung-tactical";

export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(WARUNG_CHANNEL_ID, {
      name: "Notifikasi Operasional Warung",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#fafafa",
      sound: "default",
    });
  }
}

export async function registerForPushTokenAsync(): Promise<{
  token: string | null;
  reason?: string;
}> {
  if (!Device.isDevice) {
    return {
      token: null,
      reason:
        "Harus menggunakan HP fisik (emulator tidak menghasilkan token push valid).",
    };
  }

  await ensureAndroidChannel();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    finalStatus = req.status;
  }

  if (finalStatus !== "granted") {
    return { token: null, reason: "Izin notifikasi ditolak pengguna." };
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  const tokenData = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

  return { token: tokenData.data };
}

export async function scheduleInstantWarungAlert(
  title: string,
  body: string,
  screen: string = "/(app)",
): Promise<string> {
  await ensureAndroidChannel();
  return Notifications.scheduleNotificationAsync({
    content: { title, body, sound: "default", data: { screen } },
    trigger: null,
  });
}

export async function scheduleCookDeadlineAlert(
  orderId: string,
  orderTitle: string,
  seconds: number = 15,
  screen: string = "/(app)",
): Promise<string> {
  await ensureAndroidChannel();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Tenggat Masak 15 Detik!",
      body: `Pesanan "${orderTitle}" sudah dibayar — target masak selesai dalam ${seconds} detik.`,
      sound: "default",
      data: { screen, orderId, type: "cook_deadline" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, seconds),
      repeats: false,
      channelId: WARUNG_CHANNEL_ID,
    },
  });
}

export async function cancelOrderCookAlert(
  notificationId: string,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function cancelSpecificReminder(
  notificationId: string,
): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
  Alert.alert("Dibatalkan", "Notifikasi terjadwal berhasil dibatalkan.");
}

export async function clearAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  Alert.alert("Dibersihkan", "Semua notifikasi terjadwal & aktif dihapus.");
}

export function extractTargetScreen(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const screen = (data as { screen?: unknown }).screen;
  if (typeof screen !== "string" || !screen.startsWith("/")) return null;
  return screen;
}