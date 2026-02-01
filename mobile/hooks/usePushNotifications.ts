import { useState, useEffect, useRef } from "react";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>(
    undefined,
  );
  const [notification, setNotification] = useState<
    Notifications.Notification | undefined
  >(undefined);
  const notificationListener = useRef<Notifications.Subscription | undefined>(
    undefined,
  );
  const responseListener = useRef<Notifications.Subscription | undefined>(
    undefined,
  );

  useEffect(() => {
    registerForPushNotificationsAsync().then((token) =>
      setExpoPushToken(token),
    );

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        setNotification(notification);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log(response);
      });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  return {
    expoPushToken,
    notification,
  };
}

async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      alert("Failed to get push token for push notification!");
      return;
    }

    // Attempt to get the token.
    // In bare workflow, project ID is required. In managed, it's often automatic or pulled from config.
    try {
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.manifest2?.extra?.eas?.projectId;
      if (!projectId) {
        console.log(
          "Project ID not found. Attempting to get token without explicit ID...",
        );
      }
      token = (
        await Notifications.getExpoPushTokenAsync({
          projectId,
        })
      ).data;
      console.log("Push Token:", token);

      // Register token with backend
      // REPLACE WITH YOUR BACKEND URL
      // If using Android Emulator, use 10.0.2.2
      // If using Physical Device, use your computer's IP address
      const BACKEND_URL = "http://10.25.178.163:3000";

      console.log(`Attempting to register token at ${BACKEND_URL}...`);
      try {
        const response = await fetch(`${BACKEND_URL}/register-token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ token }),
        });
        if (response.ok) {
          console.log("Token registered with backend successfully");
        } else {
          console.error("Backend returned error:", await response.text());
        }
      } catch (err: any) {
        console.error("Failed to register token with backend:", err);
        alert(
          `Failed to register with backend: ${err.message}. Check that your computer and phone are on the same Wi-Fi and the IP is correct (${BACKEND_URL})`,
        );
      }
    } catch (e: any) {
      console.error("Error fetching token:", e);
      if (
        e.message.includes(
          "functionality provided by expo-notifications was removed from Expo Go",
        )
      ) {
        alert(
          "Limitation: Remote Push Notifications are no longer supported in Expo Go on Android (SDK 53+). You must use a Development Build or test on iOS/Emulator. We will enable Local Notifications for testing.",
        );
        return undefined;
      }
      alert(`Failed to get push token: ${e.message}`);
    }
  } else {
    alert("Must use physical device for Push Notifications");
  }

  return token;
}
