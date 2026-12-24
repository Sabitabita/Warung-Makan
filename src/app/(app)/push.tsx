import { registerForPushTokenAsync } from "@/services/notificationService";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PushTokenScreen() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("Belum mendaftarkan token.");
  const [loading, setLoading] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(app)" as never);
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    try {
      const res = await registerForPushTokenAsync();
      if (res.token) {
        setToken(res.token);
        setStatusMsg("Token push aktif (siap diuji di Expo Push Tool).");
      } else {
        setStatusMsg(res.reason ?? "Gagal mengambil token.");
      }
    } catch (err) {
      setStatusMsg(String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    Alert.alert("Tersalin", "ExponentPushToken berhasil disalin.");
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
        <Text style={styles.backText}>← Kembali</Text>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.title}>Token Push Warung</Text>
        <Text style={styles.status}>{statusMsg}</Text>
        <Text style={styles.tokenBox} selectable>
          {token ?? "-"}
        </Text>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Ambil / Daftar Token</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryBtn, !token && { opacity: 0.5 }]}
          onPress={handleCopy}
          disabled={!token}
        >
          <Text style={styles.btnText}>Salin Token</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8", padding: 16 },
  backBtn: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  backText: { fontWeight: "bold", color: "#2c3e50" },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: "bold", color: "#222" },
  status: { fontSize: 13, color: "#555" },
  tokenBox: {
    backgroundColor: "#f1f5f9",
    padding: 12,
    borderRadius: 8,
    fontSize: 12,
    color: "#0f172a",
  },
  primaryBtn: {
    backgroundColor: "#ff8c00",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryBtn: {
    backgroundColor: "#2980b9",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "bold" },
});