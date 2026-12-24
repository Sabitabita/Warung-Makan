import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getExpoPushTokenForTesting } from "@/services/expoPushService";

// Opsional: jika sudah install `expo-clipboard`, uncomment baris di bawah ini
// import * as Clipboard from "expo-clipboard";

export default function PushScreen() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleAmbilToken = async () => {
    if (loading) return;
    setLoading(true);
    setCopied(false);

    try {
      const expoToken = await getExpoPushTokenForTesting();
      setToken(expoToken);
    } catch (err) {
      Alert.alert("Gagal Ambil Token", String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSalinToken = async () => {
    if (!token) return;

    try {
      // Jika sudah pakai expo-clipboard:
      // await Clipboard.setStringAsync(token);
      // setCopied(true);
      // Alert.alert("Tersalin", "Expo Push Token sudah disalin ke clipboard.");

      Alert.alert(
        "Token Siap Disalin",
        "Install `expo-clipboard` untuk salin otomatis, atau blok teks token di bawah ini:\n\n" +
          token,
      );
    } catch (err) {
      Alert.alert("Gagal Menyalin", String(err));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Expo Push Token (Testing)</Text>
        <Text style={styles.subtitle}>
          Ambil token dari Expo Go lalu kirim push uji coba lewat Expo Push API.
        </Text>

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.disabledBtn]}
          onPress={handleAmbilToken}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Ambil Push Token</Text>
          )}
        </TouchableOpacity>

        <View style={styles.tokenBox}>
          <Text style={styles.tokenLabel}>Token:</Text>
          <Text selectable style={styles.tokenText}>
            {token ?? "Belum ada token. Tekan tombol di atas."}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.secondaryBtn, !token && styles.disabledBtn]}
          onPress={handleSalinToken}
          disabled={!token}
        >
          <Text style={styles.btnText}>
            {copied ? "Tersalin ✓" : "Salin Token"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f4f6f8",
    padding: 16,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    gap: 12,
    elevation: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  subtitle: {
    fontSize: 13,
    color: "#4b5563",
    lineHeight: 18,
  },
  primaryBtn: {
    backgroundColor: "#16a085",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryBtn: {
    backgroundColor: "#2c3e50",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  disabledBtn: {
    opacity: 0.6,
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  tokenBox: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  tokenLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  tokenText: {
    fontSize: 13,
    color: "#0f172a",
  },
});