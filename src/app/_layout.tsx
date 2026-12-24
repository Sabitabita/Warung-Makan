import {
  configureNotificationHandler,
  extractTargetScreen,
} from "@/services/notificationService";
import * as Notifications from "expo-notifications";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { AuthProvider, useAuth } from "../../contexts/AuthContext";

configureNotificationHandler();

function RootNavigator() {
  const { user } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();

  const receivedSub = useRef<Notifications.EventSubscription | null>(null);
  const responseSub = useRef<Notifications.EventSubscription | null>(null);
  const handledColdStart = useRef(false);
  const pendingScreen = useRef<string | null>(null);

  useEffect(() => {
    const navigateTarget = (data: unknown) => {
      const target = extractTargetScreen(data);
      if (!target) return;
      if (!user) {
        pendingScreen.current = target;
        return;
      }
      if (target !== pathname) {
        router.push(target as never);
      }
    };

    receivedSub.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log("Foreground notif:", notification.request.content);
      },
    );

    responseSub.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        navigateTarget(response.notification.request.content.data);
      });

    if (!handledColdStart.current) {
      handledColdStart.current = true;
      Notifications.getLastNotificationResponseAsync().then((response) => {
        if (!response) return;
        navigateTarget(response.notification.request.content.data);
      });
    }

    return () => {
      receivedSub.current?.remove();
      responseSub.current?.remove();
    };
  }, [router, pathname, user]);

  useEffect(() => {
    const inAuthGroup = segments[0] === "(auth)";

    if (!user && !inAuthGroup) {
      router.replace("/(auth)/login" as never);
      return;
    }

    if (user && inAuthGroup) {
      const target = pendingScreen.current ?? "/(app)";
      pendingScreen.current = null;
      router.replace(target as never);
      return;
    }

    if (user && pendingScreen.current) {
      const target = pendingScreen.current;
      pendingScreen.current = null;
      if (target !== pathname) {
        router.push(target as never);
      }
    }
  }, [user, segments, pathname, router]);

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}