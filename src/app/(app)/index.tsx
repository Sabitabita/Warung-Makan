import {
  BarcodeScanningResult,
  CameraType,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../lib/supabase";

export interface CatatanMakanan {
  id: string;
  user_id: string;
  title: string;
  reward_points: number;
  status: "pending" | "completed";
  created_at: string;
}

export default function WarungHomeScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const [items, setItems] = useState<CatatanMakanan[]>([]);
  const [title, setTitle] = useState("");
  const [porsi, setPorsi] = useState("10");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back");
  const [payingItem, setPayingItem] = useState<CatatanMakanan | null>(null);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  const triggerSuccessHaptic = async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Abaikan jika perangkat tidak mendukung haptics
    }
  };

  const triggerDeleteHaptic = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Abaikan jika perangkat tidak mendukung haptics
    }
  };

  const fetchItems = useCallback(
    async (isPullToRefresh = false) => {
      if (!user) return;
      if (isPullToRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const { data, error } = await supabase
          .from("missions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) {
          Alert.alert("Gagal Memuat Data Warung", error.message);
          return;
        }

        setItems((data ?? []) as CatatanMakanan[]);
      } catch (err) {
        Alert.alert("Kesalahan Sistem", String(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user],
  );

  useEffect(() => {
    if (user) {
      fetchItems(false);
    } else {
      setItems([]);
      setLoading(false);
    }
  }, [user, fetchItems]);

  const handleAddItem = async () => {
    if (submitting || !user) return;

    const cleanTitle = title.trim();
    const parsedPorsi = Number.parseInt(porsi, 10);
    const jumlahPorsi =
      Number.isNaN(parsedPorsi) || parsedPorsi <= 0 ? 10 : parsedPorsi;

    if (!cleanTitle) {
      Alert.alert(
        "Validasi Gagal",
        "Nama menu atau catatan makanan wajib diisi.",
      );
      return;
    }

    setSubmitting(true);
    const tempId = `temp-${Date.now()}`;
    const prevItems = items;

    const optimisticItem: CatatanMakanan = {
      id: tempId,
      user_id: user.id,
      title: cleanTitle,
      reward_points: jumlahPorsi,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    setItems((prev) => [optimisticItem, ...prev]);
    setTitle("");

    try {
      const { data, error } = await supabase
        .from("missions")
        .insert([
          {
            title: cleanTitle,
            reward_points: jumlahPorsi,
            user_id: user.id,
          },
        ])
        .select()
        .single();

      if (error) {
        setItems(prevItems);
        Alert.alert("Gagal Menyimpan Data", error.message);
        return;
      }

      if (data) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === tempId ? (data as CatatanMakanan) : row,
          ),
        );
      }

      await triggerSuccessHaptic();
    } catch (err) {
      setItems(prevItems);
      Alert.alert("Kesalahan Sistem", String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: CatatanMakanan) => {
    if (!user) return;
    const nextStatus: "pending" | "completed" =
      item.status === "pending" ? "completed" : "pending";
    const prevItems = items;

    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, status: nextStatus } : row,
      ),
    );

    try {
      const { error } = await supabase
        .from("missions")
        .update({ status: nextStatus })
        .eq("id", item.id)
        .eq("user_id", user.id);

      if (error) {
        setItems(prevItems);
        Alert.alert("Gagal Memperbarui Status", error.message);
        return;
      }

      await triggerSuccessHaptic();
    } catch (err) {
      setItems(prevItems);
      Alert.alert("Kesalahan Sistem", String(err));
    }
  };

  const handleOpenQrisScanner = async (item: CatatanMakanan) => {
    if (!permission) return;
    if (!permission.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert(
          "Izin Kamera Ditolak",
          "Aktifkan izin kamera untuk memindai QRIS pembayaran pelanggan.",
        );
        return;
      }
    }
    setScannedData(null);
    setPayingItem(item);
  };

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (!payingItem || scannedData || processingPayment) return;
    setScannedData(result.data);
  };

  const handleConfirmQrisPayment = async () => {
    if (!payingItem || !user || processingPayment) return;
    setProcessingPayment(true);
    const targetItem = payingItem;
    const prevItems = items;

    setItems((prev) =>
      prev.map((row) =>
        row.id === targetItem.id ? { ...row, status: "completed" } : row,
      ),
    );

    try {
      const { error } = await supabase
        .from("missions")
        .update({ status: "completed" })
        .eq("id", targetItem.id)
        .eq("user_id", user.id);

      if (error) {
        setItems(prevItems);
        Alert.alert("Gagal Menyelesaikan Pembayaran", error.message);
        return;
      }

      await triggerSuccessHaptic();
      setPayingItem(null);
      setScannedData(null);
      Alert.alert(
        "Pembayaran QRIS Berhasil",
        `Pesanan "${targetItem.title}" ditandai Selesai.`,
      );
    } catch (err) {
      setItems(prevItems);
      Alert.alert("Kesalahan Sistem", String(err));
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!user) return;
    const prevItems = items;
    setItems((prev) => prev.filter((row) => row.id !== id));

    try {
      const { error } = await supabase
        .from("missions")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) {
        setItems(prevItems);
        Alert.alert("Gagal Menghapus Data", error.message);
        return;
      }

      await triggerDeleteHaptic();
    } catch (err) {
      setItems(prevItems);
      Alert.alert("Kesalahan Sistem", String(err));
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
    } catch (err) {
      Alert.alert("Gagal Sign Out", String(err));
    } finally {
      setSigningOut(false);
    }
  };

  if (payingItem) {
    if (!permission) {
      return (
        <SafeAreaView style={styles.cameraContainer}>
          <Text style={styles.cameraStatus}>Memeriksa izin kamera...</Text>
        </SafeAreaView>
      );
    }

    if (!permission.granted) {
      return (
        <SafeAreaView style={styles.cameraContainer}>
          <Text style={styles.cameraStatus}>
            Izin kamera diperlukan untuk scan QRIS pembayaran
          </Text>
          <TouchableOpacity style={styles.payBtn} onPress={requestPermission}>
            <Text style={styles.btnText}>Izinkan Kamera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.cancelCameraBtn}
            onPress={() => {
              setPayingItem(null);
              setScannedData(null);
            }}
          >
            <Text style={styles.cancelCameraText}>Batal</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.cameraContainer}>
        <View style={styles.scannerHeader}>
          <Text style={styles.scannerTitle}>
            Scan QRIS: {payingItem.title} ({payingItem.reward_points} porsi)
          </Text>
        </View>

        <CameraView
          style={{ flex: 1 }}
          facing={facing}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={scannedData ? undefined : handleBarcodeScanned}
        />

        <View style={styles.scannerFooter}>
          <Text style={styles.scannedText} numberOfLines={2}>
            {scannedData
              ? `QRIS Terbaca: ${scannedData}`
              : "Arahkan kamera ke kode QRIS pembayaran pelanggan..."}
          </Text>

          <View style={styles.scannerActions}>
            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() => {
                setPayingItem(null);
                setScannedData(null);
              }}
              disabled={processingPayment}
            >
              <Text style={styles.btnText}>Batal</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.controlBtn}
              onPress={() =>
                setFacing((prev) => (prev === "back" ? "front" : "back"))
              }
              disabled={processingPayment}
            >
              <Text style={styles.btnText}>Ganti Kamera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmPayBtn,
                (!scannedData || processingPayment) && styles.disabledBtn,
              ]}
              onPress={handleConfirmQrisPayment}
              disabled={!scannedData || processingPayment}
            >
              {processingPayment ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.btnText}>Selesai Bayar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const callsign = user?.user_metadata?.callsign ?? "Staf Warung";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerCard}>
        <View style={styles.userInfo}>
          <Text style={styles.headerTitle}>Warung Makan</Text>
          <Text style={styles.userMeta} numberOfLines={1}>
            {callsign} • {user?.email}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.signOutBtn, signingOut && styles.disabledBtn]}
          onPress={handleSignOut}
          disabled={signingOut}
        >
          {signingOut ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.signOutText}>Sign Out</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.moduleRow}>
        <TouchableOpacity
          style={[styles.moduleBtn, { backgroundColor: "#8e44ad" }]}
          onPress={() => router.push("/(app)/staff")}
        >
          <Text style={styles.moduleBtnText}>👥 Staff</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.moduleBtn, { backgroundColor: "#ff8c00" }]}
          onPress={() => router.push("/(app)/branches")}
        >
          <Text style={styles.moduleBtnText}>🏪 Cabang</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.moduleBtn, { backgroundColor: "#2980b9" }]}
          onPress={() => router.push("/(app)/inventory")}
        >
          <Text style={styles.moduleBtnText}>📦 Inventory</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.moduleBtn, { backgroundColor: "#16a085" }]}
          onPress={() => router.push("/(app)/document" as never)}
        >
          <Text style={styles.moduleBtnText}>📄 Dokumen</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Catat Menu / Bahan Makanan</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Nasi Goreng Kampung / Ayam Bakar"
          value={title}
          onChangeText={setTitle}
          editable={!submitting}
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.porsiInput]}
            placeholder="Porsi"
            value={porsi}
            onChangeText={setPorsi}
            keyboardType="numeric"
            editable={!submitting}
          />
          <TouchableOpacity
            style={[styles.addBtn, submitting && styles.disabledBtn]}
            onPress={handleAddItem}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.addBtnText}>Simpan</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>
        Daftar Catatan Warung (Akun Aktif)
      </Text>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#ff8c00" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchItems(true)}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Belum ada catatan makanan untuk akun ini.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemContent}
                onPress={() => handleToggleStatus(item)}
              >
                <Text
                  style={[
                    styles.itemTitle,
                    item.status === "completed" && styles.completedTitle,
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={styles.itemMeta}>
                  {item.status === "completed" ? "Selesai" : "Diproses"} •{" "}
                  {item.reward_points} porsi
                </Text>
              </TouchableOpacity>

              <View style={styles.itemActions}>
                {item.status === "pending" && (
                  <TouchableOpacity
                    style={styles.payBtn}
                    onPress={() => handleOpenQrisScanner(item)}
                  >
                    <Text style={styles.payText}>Bayar</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteItem(item.id)}
                >
                  <Text style={styles.deleteText}>Hapus</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8", padding: 16 },
  headerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
  },
  userInfo: { flex: 1, marginRight: 10 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#222" },
  userMeta: { fontSize: 12, color: "#666", marginTop: 2 },
  signOutBtn: {
    backgroundColor: "#d9534f",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    minWidth: 84,
    alignItems: "center",
  },
  disabledBtn: { opacity: 0.65 },
  signOutText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
  moduleRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  moduleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    elevation: 1,
  },
  moduleBtnText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 13,
  },
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#fafafa",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 10,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  porsiInput: { flex: 0.35, marginBottom: 0 },
  addBtn: {
    flex: 0.65,
    backgroundColor: "#ff8c00",
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: "center",
  },
  addBtnText: { color: "#fff", fontWeight: "bold", fontSize: 14 },
  centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyBox: { padding: 24, alignItems: "center" },
  emptyText: { color: "#777", fontSize: 13 },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    elevation: 1,
  },
  itemContent: { flex: 1, marginRight: 8 },
  itemTitle: { fontSize: 15, fontWeight: "600", color: "#222" },
  completedTitle: { textDecorationLine: "line-through", color: "#888" },
  itemMeta: { fontSize: 12, color: "#666", marginTop: 3 },
  itemActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  payBtn: {
    backgroundColor: "#27ae60",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  payText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  deleteBtn: {
    backgroundColor: "#fdecea",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteText: { color: "#c0392b", fontSize: 12, fontWeight: "700" },
  cameraContainer: { flex: 1, backgroundColor: "#000" },
  cameraStatus: {
    color: "#fff",
    fontSize: 15,
    textAlign: "center",
    marginTop: 40,
    paddingHorizontal: 20,
  },
  cancelCameraBtn: { alignSelf: "center", marginTop: 12, padding: 8 },
  cancelCameraText: { color: "#ddd", fontSize: 13 },
  scannerHeader: {
    backgroundColor: "#111",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  scannerTitle: { color: "#fff", fontSize: 14, fontWeight: "bold" },
  scannerFooter: {
    backgroundColor: "#111",
    padding: 14,
    gap: 10,
  },
  scannedText: { color: "#e2e8f0", fontSize: 12 },
  scannerActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  controlBtn: {
    backgroundColor: "#334155",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    flex: 1,
  },
  confirmPayBtn: {
    backgroundColor: "#27ae60",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
    flex: 1.2,
  },
  btnText: { color: "#fff", fontWeight: "bold", fontSize: 12 },
});
