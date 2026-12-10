import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CabangWarung, getCabangWarung } from "../../services/warungApi";

export default function BranchesScreen() {
  const router = useRouter();
  const [cabang, setCabang] = useState<CabangWarung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [loadingLocation, setLoadingLocation] = useState(false);

  useEffect(() => {
    getCabangWarung()
      .then((data) => setCabang(data))
      .catch((err) => setError(String(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(app)");
    }
  };

  const handleGetCurrentLocation = async () => {
    if (loadingLocation) return;
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Izin Lokasi Ditolak",
          "Aktifkan izin lokasi untuk mengecek posisi perangkat saat ini.",
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
    } catch (err) {
      Alert.alert("Gagal Mengambil Lokasi", String(err));
    } finally {
      setLoadingLocation(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Text style={styles.backText}>← Kembali</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.locBtn, loadingLocation && styles.disabledBtn]}
          onPress={handleGetCurrentLocation}
          disabled={loadingLocation}
        >
          {loadingLocation ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.locBtnText}>Cek Lokasi Saya</Text>
          )}
        </TouchableOpacity>
      </View>

      {location && (
        <View style={styles.locCard}>
          <Text style={styles.locTitle}>Koordinat Perangkat Saat Ini</Text>
          <Text style={styles.locText}>
            Latitude: {location.coords.latitude}
          </Text>
          <Text style={styles.locText}>
            Longitude: {location.coords.longitude}
          </Text>
          <Text style={styles.locText}>
            Accuracy: {location.coords.accuracy ?? "Tidak tersedia"} meter
          </Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#ff8c00" style={{ flex: 1 }} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={cabang}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.title}>🏪 Warung Cabang {item.name}</Text>
              <Text style={styles.sub}>
                Wilayah: Kota Malang, Jawa Timur (Kode Area: {item.id})
              </Text>
              <Text style={styles.status}>● Operasional Aktif</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8", padding: 16 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 8,
  },
  backBtn: {
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  backText: { color: "#2c3e50", fontWeight: "bold", fontSize: 13 },
  locBtn: {
    backgroundColor: "#ff8c00",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 120,
    alignItems: "center",
  },
  locBtnText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
  disabledBtn: { opacity: 0.65 },
  locCard: {
    backgroundColor: "#fff8f0",
    borderWidth: 1,
    borderColor: "#ffd6a5",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  locTitle: { fontSize: 14, fontWeight: "bold", color: "#d35400" },
  locText: { fontSize: 12, color: "#444", marginTop: 2 },
  error: { color: "red", padding: 20, textAlign: "center" },
  card: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    elevation: 2,
  },
  title: { fontSize: 16, fontWeight: "bold", color: "#ff8c00" },
  sub: { fontSize: 13, color: "#555", marginTop: 4 },
  status: { fontSize: 12, color: "#27ae60", fontWeight: "bold", marginTop: 6 },
});
