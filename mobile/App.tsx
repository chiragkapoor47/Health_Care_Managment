import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'records' | 'consent' | 'ai'>('dashboard');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello Rahul! I am your AI Medical Assistant. I have verified access to your active prescriptions, lipid profile test, and allergy profile. How can I assist you today?',
    },
  ]);

  const patient = {
    name: 'Rahul Sharma',
    patientId: 'PAT-2026-8941',
    abhaId: '91-4402-9812-7721',
    bloodGroup: 'B+',
    allergies: ['Penicillin & Beta-Lactam Antibiotics', 'Peanuts'],
    prescriptions: [
      {
        code: 'RX-2026-904128',
        doctor: 'Dr. Ananya Sharma',
        items: [
          'Atorva 20mg Tablet - 0-0-1 (30 days)',
          'Augmentin 625 Duo - 1-0-1 (5 days)',
        ],
        status: 'ACTIVE',
      },
    ],
    labReports: [
      {
        code: 'LBR-2026-339102',
        test: 'Lipid Profile Comprehensive',
        date: '26 Oct 2026',
        results: [
          { name: 'Total Cholesterol', val: '238.4 mg/dL', flag: 'HIGH' },
          { name: 'Triglycerides', val: '185.0 mg/dL', flag: 'HIGH' },
          { name: 'HDL Cholesterol', val: '42.1 mg/dL', flag: 'NORMAL' },
          { name: 'LDL Cholesterol', val: '159.3 mg/dL', flag: 'HIGH' },
        ],
      },
    ],
    consents: [
      {
        id: 'c1',
        doctor: 'Dr. Ananya Sharma, MD',
        scope: 'ALL (Prescriptions, Labs, Consultations)',
        status: 'ACTIVE',
        validUntil: '31 Dec 2026',
      },
    ],
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    const q = chatInput;
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);

    // Simulated RAG clinical response
    setTimeout(() => {
      let reply = `Based on your verified medical records, you are currently prescribed Atorva 20mg for cholesterol management and Augmentin 625 Duo for 5 days. Your recent Lipid test shows elevated LDL (159.3 mg/dL).`;
      if (q.toLowerCase().includes('allergy')) {
        reply = `You have a documented severe allergy to Penicillin & Beta-Lactam antibiotics. Always inform attending doctors before starting anti-infectives.`;
      } else if (q.toLowerCase().includes('chest pain')) {
        reply = `⚠️ EMERGENCY WARNING: If you are experiencing chest pain, please call emergency services (911/112) or go to the nearest hospital emergency room immediately!`;
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    }, 600);
  };

  const handleRevoke = (id: string) => {
    Alert.alert('Consent Revoked', 'Consent revoked and permanently registered on Hyperledger Fabric.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#020617" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>AegisHealth Patient</Text>
          <Text style={styles.headerSubtitle}>Hyperledger Fabric • Sovereign EMR</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>B+ Positive</Text>
        </View>
      </View>

      {/* Tab Navigation */}
      <View style={styles.navRow}>
        {(['dashboard', 'records', 'consent', 'ai'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.navButton, activeTab === tab && styles.navButtonActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.navText, activeTab === tab && styles.navTextActive]}>
              {tab.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView style={styles.content}>
        {activeTab === 'dashboard' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{patient.name}</Text>
            <Text style={styles.metaText}>Patient ID: {patient.patientId}</Text>
            <Text style={styles.metaText}>ABHA ID: {patient.abhaId}</Text>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Documented Allergies</Text>
            </View>
            {patient.allergies.map((a, i) => (
              <Text key={i} style={styles.allergyItem}>⚠️ {a}</Text>
            ))}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Electronic Prescriptions</Text>
            </View>
            <Text style={styles.bodyText}>• {patient.prescriptions[0].code} ({patient.prescriptions[0].doctor})</Text>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Diagnostic Reports</Text>
            </View>
            <Text style={styles.bodyText}>• {patient.labReports[0].test} ({patient.labReports[0].date})</Text>
          </View>
        )}

        {activeTab === 'records' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Prescription: {patient.prescriptions[0].code}</Text>
              <Text style={styles.metaText}>Prescribed by: {patient.prescriptions[0].doctor}</Text>
              {patient.prescriptions[0].items.map((item, idx) => (
                <Text key={idx} style={styles.bodyText}>- {item}</Text>
              ))}
              <Text style={styles.hashText}>Anchored on Hyperledger Fabric: COMMITTED</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>{patient.labReports[0].test}</Text>
              <Text style={styles.metaText}>Report Code: {patient.labReports[0].code}</Text>
              {patient.labReports[0].results.map((res, i) => (
                <View key={i} style={styles.resultRow}>
                  <Text style={styles.resultName}>{res.name}</Text>
                  <Text style={[styles.resultVal, res.flag === 'HIGH' && styles.alertVal]}>
                    {res.val} ({res.flag})
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {activeTab === 'consent' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Patient Consent Engine</Text>
            <Text style={styles.metaText}>Granular, zero-trust authorization delegated to clinicians</Text>

            {patient.consents.map((c) => (
              <View key={c.id} style={styles.consentItem}>
                <Text style={styles.consentDoctor}>{c.doctor}</Text>
                <Text style={styles.metaText}>Scope: {c.scope}</Text>
                <Text style={styles.metaText}>Valid until: {c.validUntil}</Text>
                <TouchableOpacity style={styles.revokeButton} onPress={() => handleRevoke(c.id)}>
                  <Text style={styles.revokeText}>Revoke Access Immediately</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'ai' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>AI Clinical Assistant</Text>
            <Text style={styles.disclaimerText}>
              Educational only. Never definitive diagnosis or self-prescription.
            </Text>

            <View style={styles.chatArea}>
              {messages.map((m, idx) => (
                <View key={idx} style={[styles.chatBubble, m.role === 'user' ? styles.userBubble : styles.botBubble]}>
                  <Text style={styles.chatText}>{m.text}</Text>
                </View>
              ))}
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                placeholder="Ask about medications or lab test..."
                placeholderTextColor="#64748b"
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity style={styles.sendButton} onPress={handleSendChat}>
                <Text style={styles.sendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#020617' },
  header: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#1e293b' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#f8fafc' },
  headerSubtitle: { fontSize: 11, color: '#38bdf8' },
  badge: { backgroundColor: '#0c4a6e', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#38bdf8', fontSize: 10, fontWeight: 'bold' },
  navRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: '#1e293b' },
  navButton: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  navButtonActive: { borderBottomWidth: 2, borderColor: '#38bdf8' },
  navText: { color: '#64748b', fontSize: 11, fontWeight: 'bold' },
  navTextActive: { color: '#38bdf8' },
  content: { padding: 16 },
  card: { backgroundColor: '#0f172a', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#1e293b' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#f8fafc', marginBottom: 4 },
  metaText: { fontSize: 11, color: '#94a3b8', marginBottom: 4 },
  sectionHeader: { marginTop: 12, marginBottom: 4 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#38bdf8' },
  allergyItem: { fontSize: 11, color: '#fca5a5', marginTop: 2 },
  bodyText: { fontSize: 12, color: '#cbd5e1', marginTop: 2 },
  hashText: { fontSize: 9, color: '#10b981', marginTop: 8, fontFamily: 'monospace' },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderColor: '#1e293b' },
  resultName: { color: '#e2e8f0', fontSize: 11 },
  resultVal: { color: '#10b981', fontSize: 11, fontWeight: 'bold' },
  alertVal: { color: '#f87171' },
  consentItem: { marginTop: 12, padding: 12, backgroundColor: '#020617', borderRadius: 12 },
  consentDoctor: { color: '#f8fafc', fontWeight: 'bold', fontSize: 13, marginBottom: 2 },
  revokeButton: { marginTop: 8, backgroundColor: '#881337', padding: 8, borderRadius: 8, alignItems: 'center' },
  revokeText: { color: '#fecdd3', fontSize: 11, fontWeight: 'bold' },
  disclaimerText: { fontSize: 10, color: '#64748b', marginBottom: 12, fontStyle: 'italic' },
  chatArea: { minHeight: 180, marginBottom: 12 },
  chatBubble: { padding: 10, borderRadius: 12, marginVertical: 4, maxWidth: '85%' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: '#0284c7' },
  botBubble: { alignSelf: 'flex-start', backgroundColor: '#020617', borderWidth: 1, borderColor: '#1e293b' },
  chatText: { color: '#f8fafc', fontSize: 11, lineHeight: 16 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: '#020617', borderWidth: 1, borderColor: '#1e293b', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, color: '#fff', fontSize: 12 },
  sendButton: { backgroundColor: '#0284c7', paddingHorizontal: 16, borderRadius: 10, justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
});
