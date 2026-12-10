import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../lib/supabase";
import { BahanWarung, getStokWarung } from "../../services/warungApi";

export default function InventoryScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [barang, setBarang] = useState<BahanWarung[]>([]);
  const [cari, setCari] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingName, setAddingName] = useState<string | null>(null);

  const muatStok = async (keyword: string = "") => {
    try {
      setLoading(true);
      setError(null);
      const data = await getStokWarung(keyword.trim());
      setBarang(data);
    } catch (err) {
      setBarang([]);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    muatStok();
  }, []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(app)");
    }
  };

  const handleTambahKeMissions = async (item: BahanWarung) => {
    if (!user) {
      Alert.alert("Belum Login", "Silakan login terlebih dahulu.");
      return;
    }

    const namaBahan = item.strIngredient.trim();
    if (!namaBahan || addingName === namaBahan) return;

    setAddingName(namaBahan);
    try {
      const { error: insertError } = await supabase.from("missions").insert([
        {
          title: `Stok Bahan: ${namaBahan}`,
          reward_points: 10,
          user_id: user.id,
        },
      ]);

      if (insertError) {
        Alert.alert("Gagal Menambahkan ke Mission", insertError.message);
        return;
      }

      try {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      } catch {
        // Abaikan jika perangkat tidak mendukung haptics
      }

      Alert.alert(
        "Berhasil Ditambahkan",
        `"${namaBahan}" sudah masuk ke daftar catatan/mission.`,
        [
          { text: "Tetap di Inventory", style: "cancel" },
          { text: "Lihat di Utama", onPress: () => router.replace("/(app)") },
        ],
      );
    } catch (err) {
      Alert.alert("Kesalahan Sistem", String(err));
    } finally {
      setAddingName(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Text style={styles.backText}>← Kembali</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Cari bahan (chicken, beef, rice, egg, milk)..."
          placeholderTextColor="#888"
          value={cari}
          onChangeText={setCari}
          onSubmitEditing={() => muatStok(cari)}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.btn} onPress={() => muatStok(cari)}>
          <Text style={styles.btnText}>Cari</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2980b9" style={{ flex: 1 }} />
      ) : error ? (
        <View style={{ alignItems: "center", marginTop: 30 }}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity
            style={styles.btnReset}
            onPress={() => {
              setCari("");
              muatStok("");
            }}
          >
            <Text style={styles.btnText}>Muat Semua Stok</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={barang}
          keyExtractor={(item, index) =>
            item.idIngredient
              ? String(item.idIngredient)
              : `${item.strIngredient}-${index}`
          }
          renderItem={({ item }) => {
            const cleanName = encodeURIComponent(item.strIngredient.trim());
            const isAdding = addingName === item.strIngredient.trim();

            return (
              <View style={styles.card}>
                <Image
                  source={{
                    uri: `https://www.themealdb.com/images/ingredients/${cleanName}-Small.png`,
                  }}
                  style={styles.thumb}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.title}>{item.strIngredient}</Text>
                  <Text style={styles.sub} numberOfLines={2}>
                    {item.strDescription ||
                      "Bahan pokok & kebutuhan dapur warung"}
                  </Text>
                  <Text style={styles.code}>
                    Kode Barang: #{item.idIngredient}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.addMissionBtn,
                      isAdding && styles.disabledBtn,
                    ]}
                    onPress={() => handleTambahKeMissions(item)}
                    disabled={isAdding}
                  >
                    {isAdding ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.addMissionText}>
                        + Tambah ke Mission
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8", padding: 16 },
  topBar: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  backBtn: {
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  backText: { color: "#2c3e50", fontWeight: "bold", fontSize: 13 },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  btn: {
    backgroundColor: "#2980b9",
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  btnReset: {
    backgroundColor: "#2980b9",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  btnText: { color: "#fff", fontWeight: "bold" },
  error: { color: "red", textAlign: "center" },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    alignItems: "center",
    elevation: 2,
  },
  thumb: { width: 60, height: 60, borderRadius: 8, backgroundColor: "#f9f9f9" },
  title: { fontSize: 15, fontWeight: "bold", color: "#2c3e50" },
  sub: { fontSize: 12, color: "#666", marginVertical: 2 },
  code: { fontSize: 11, color: "#2980b9", fontWeight: "600" },
  addMissionBtn: {
    marginTop: 8,
    backgroundColor: "#ff8c00",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  addMissionText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
  disabledBtn: { opacity: 0.6 },
});
