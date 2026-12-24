import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

export async function getExpoPushTokenForTesting(): Promise<string> {
  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;

  if (status !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    status = req.status;
  }

  if (status !== 'granted') {
    throw new Error('Izin notifikasi di iPhone belum diizinkan.');
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId;

  if (!projectId) {
    throw new Error('projectId EAS tidak ditemukan. Jalankan eas init dulu.');
  }

  const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
  return tokenRes.data;
}