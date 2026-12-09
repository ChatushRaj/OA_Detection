import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, TextInput, Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getPatients, uploadScan } from '../services/api';
import { AnimatedCard } from '../components/AnimatedUI';

type Picked = { uri: string; name?: string; mimeType?: string };

export default function UploadScanScreen({ navigation }: any) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const styles = getStyles(theme);

  const [patients, setPatients] = useState<any[]>([]);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [image, setImage] = useState<Picked | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    getPatients()
      .then((d) => {
        const list = d.patients || [];
        setPatients(list);
        if (list.length === 1 || user?.role === 'patient') setPatientId(list[0]?.id ?? null);
      })
      .catch((e) => setError(e.message));
  }, [user]);

  const pick = async (fromCamera: boolean) => {
    setError('');
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', `Allow ${fromCamera ? 'camera' : 'photo library'} access to add an X-ray.`);
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsEditing: true };
    const res = fromCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      setImage({ uri: a.uri, name: a.fileName || undefined, mimeType: a.mimeType || undefined });
      setResult(null);
    }
  };

  const analyse = async () => {
    if (!image || !patientId) {
      setError(!image ? 'Choose a knee X-ray first.' : 'Choose the patient this X-ray belongs to.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await uploadScan(patientId, image, notes);
      setResult(res.scan);
    } catch (e: any) {
      setError(e.message || 'Analysis failed.');
    } finally {
      setBusy(false);
    }
  };

  const grade: number | null = result?.grade_index ?? null;
  const gradeColor = grade != null ? theme.grades[grade] : theme.outline;
  const probs: [string, number][] = result ? Object.entries(result.all_probabilities || {}) as [string, number][] : [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>KNEE X-RAY ANALYSIS</Text>
      <Text style={styles.title}>Grade osteoarthritis severity</Text>
      <Text style={styles.subtitle}>EfficientNetV2-S + MSCCM assigns a Kellgren-Lawrence grade from 0 (healthy) to 4 (severe).</Text>

      {user?.role !== 'patient' && (
        <AnimatedCard delay={0}>
          <View style={styles.card}>
            <Text style={styles.label}>PATIENT</Text>
            {patients.length === 0 ? (
              <Text style={styles.muted}>No patients yet. Add one under Patients first.</Text>
            ) : (
              <View style={styles.chips}>
                {patients.map((p) => {
                  const active = p.id === patientId;
                  return (
                    <TouchableOpacity key={p.id} onPress={() => setPatientId(p.id)} activeOpacity={0.8}
                      style={[styles.chip, active && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                      <Text style={[styles.chipText, active && { color: theme.onPrimary }]}>{p.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </AnimatedCard>
      )}

      <AnimatedCard delay={80}>
        <View style={styles.card}>
          <Text style={styles.label}>X-RAY IMAGE</Text>
          {image ? (
            <Image source={{ uri: image.uri }} style={styles.preview} resizeMode="contain" />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderIcon}>🦵</Text>
              <Text style={styles.muted}>Anterior-posterior knee X-ray, JPG or PNG</Text>
            </View>
          )}
          <View style={styles.row}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => pick(false)} activeOpacity={0.85}>
              <Text style={styles.secondaryBtnText}>Choose photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => pick(true)} activeOpacity={0.85}>
              <Text style={styles.secondaryBtnText}>Use camera</Text>
            </TouchableOpacity>
          </View>
          {user?.role !== 'patient' && (
            <TextInput style={styles.input} value={notes} onChangeText={setNotes} multiline
              placeholder="Clinical notes (optional)" placeholderTextColor={theme.onSurfaceVariant} />
          )}
        </View>
      </AnimatedCard>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={[styles.primaryBtn, (busy || !image) && { opacity: 0.6 }]} onPress={analyse} disabled={busy} activeOpacity={0.9}>
        {busy ? <ActivityIndicator color={theme.onPrimary} /> : <Text style={styles.primaryBtnText}>Analyse X-ray</Text>}
      </TouchableOpacity>

      {result && (
        <AnimatedCard delay={0}>
          <View style={[styles.card, { borderColor: gradeColor, borderWidth: 2 }]}>
            <Text style={styles.label}>RESULT</Text>
            <Text style={[styles.resultGrade, { color: gradeColor }]}>{result.predicted_class}</Text>
            <Text style={styles.muted}>{(result.confidence * 100).toFixed(1)}% confidence (3-view test-time augmentation)</Text>
            {result.suggestions?.summary ? <Text style={styles.body}>{result.suggestions.summary}</Text> : null}
            <View style={{ marginTop: 12, gap: 8 }}>
              {probs.map(([label, value]) => (
                <View key={label}>
                  <View style={styles.probRow}>
                    <Text style={styles.probLabel}>{label}</Text>
                    <Text style={styles.probLabel}>{(value * 100).toFixed(1)}%</Text>
                  </View>
                  <View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(2, value * 100)}%` }]} /></View>
                </View>
              ))}
            </View>
            <TouchableOpacity style={[styles.secondaryBtn, { marginTop: 16 }]} activeOpacity={0.85}
              onPress={() => navigation.navigate('ScanDetail', { scanId: result.id })}>
              <Text style={styles.secondaryBtnText}>Open full report</Text>
            </TouchableOpacity>
          </View>
        </AnimatedCard>
      )}
      <Text style={styles.disclaimer}>Decision support only. A clinician must confirm every grade.</Text>
    </ScrollView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 20, paddingBottom: 48, gap: 16 },
  kicker: { color: theme.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: theme.onSurface, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: theme.onSurfaceVariant, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: theme.surfaceContainerLowest, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: theme.outlineVariant, gap: 12 },
  label: { color: theme.onSurfaceVariant, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  muted: { color: theme.onSurfaceVariant, fontSize: 13 },
  body: { color: theme.onSurface, fontSize: 14, lineHeight: 20, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainerLow },
  chipText: { color: theme.onSurface, fontWeight: '600', fontSize: 13 },
  preview: { width: '100%', height: 260, borderRadius: 14, backgroundColor: '#000' },
  placeholder: { height: 180, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.outlineVariant, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: theme.surfaceContainerLow },
  placeholderIcon: { fontSize: 36 },
  row: { flexDirection: 'row', gap: 10 },
  secondaryBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: theme.outlineVariant, backgroundColor: theme.surfaceContainerLow },
  secondaryBtnText: { color: theme.primary, fontWeight: '700', fontSize: 14 },
  input: { minHeight: 70, borderRadius: 14, borderWidth: 1, borderColor: theme.outlineVariant, padding: 12, color: theme.onSurface, backgroundColor: theme.surfaceContainerLow, textAlignVertical: 'top' },
  primaryBtn: { backgroundColor: theme.primary, paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  primaryBtnText: { color: theme.onPrimary, fontWeight: '800', fontSize: 16 },
  error: { color: theme.error, fontWeight: '600' },
  resultGrade: { fontSize: 24, fontWeight: '800' },
  probRow: { flexDirection: 'row', justifyContent: 'space-between' },
  probLabel: { color: theme.onSurfaceVariant, fontSize: 12, fontWeight: '600' },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: theme.surfaceContainerHigh, overflow: 'hidden', marginTop: 4 },
  barFill: { height: 6, borderRadius: 3, backgroundColor: theme.primary },
  disclaimer: { color: theme.onSurfaceVariant, fontSize: 12, textAlign: 'center', marginTop: 8 },
});
