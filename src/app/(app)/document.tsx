/*
document.tsx
====================================
TABLE OF CONTENTS
1.1 IMPORTS SECTION
1.2 EXPORT DEFAULT FUNCTION
  2.1 STATE SECTION
  2.2 FUNCTION SECTION
  2.3 MAIN RENDER SECTION
1.3 STYLESHEET SECTION
====================================
*/

// 1.1 IMPORTS SECTION
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// 1.2 EXPORT DEFAULT FUNCTION
export default function DocumentScreen() {
  const router = useRouter();

  // 2.1 STATE SECTION
  const [document, setDocument] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [picking, setPicking] = useState(false);

  // 2.2 FUNCTION SECTION
  async function pickDocument() {
    if (picking) return;
    setPicking(true);

    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (!result.canceled) {
        setDocument(result.assets[0]);
      }
    } catch (err) {
      Alert.alert("Gagal Memilih Dokumen", String(err));
    } finally {
      setPicking(false);
    }
  }

  // 2.3 MAIN RENDER SECTION
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>← Kembali</Text>
        </Pressable>
        <Text style={styles.title}>Document Picker</Text>
      </View>

      <Pressable
        style={[styles.button, picking && styles.buttonDisabled]}
        onPress={pickDocument}
        disabled={picking}
      >
        <Text style={styles.buttonText}>
          {picking ? "Membuka Pemilih..." : "Pilih Dokumen"}
        </Text>
      </Pressable>

      {document && (
        <View style={styles.card}>
          <Text style={styles.label}>Nama File</Text>
          <Text style={styles.value}>{document.name}</Text>

          <Text style={styles.label}>Ukuran</Text>
          <Text style={styles.value}>
            {document.size != null
              ? `${document.size} bytes`
              : "Tidak diketahui"}
          </Text>

          <Text style={styles.label}>MIME Type</Text>
          <Text style={styles.value}>
            {document.mimeType ?? "Tidak diketahui"}
          </Text>

          <Text style={styles.label}>URI</Text>
          <Text style={styles.uri}>{document.uri}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

// 1.3 STYLESHEET SECTION
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f8", padding: 20 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  backButton: {
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  backButtonText: { fontSize: 13, fontWeight: "700", color: "#333" },
  title: { fontSize: 20, fontWeight: "bold", color: "#222" },
  button: {
    backgroundColor: "#2563eb",
    padding: 13,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.65 },
  buttonText: { color: "#fff", fontWeight: "bold", fontSize: 14 },
  card: {
    marginTop: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    backgroundColor: "#fff",
    gap: 4,
  },
  label: { fontSize: 12, fontWeight: "700", color: "#555", marginTop: 4 },
  value: { fontSize: 14, color: "#222" },
  uri: { fontSize: 12, color: "#666" },
});
