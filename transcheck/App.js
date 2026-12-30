import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Platform,
} from 'react-native';

const DOCUMENTS = [
  {
    id: 'passport',
    title: 'Passport',
    subtitle: 'Identity & travel document',
    color: '#1D4ED8',
    tint: '#EFF6FF',
    items: [
      'Source document is clear and complete',
      'Names match spelling on official ID',
      'Dates follow target country format',
      'Passport number transcribed accurately',
      'Stamps and endorsements translated',
      'Translator certification statement included',
    ],
  },
  {
    id: 'birth',
    title: 'Birth Certificate',
    subtitle: 'Civil registration record',
    color: '#2563EB',
    tint: '#EFF6FF',
    items: [
      'Full legal name translated correctly',
      'Place and date of birth verified',
      'Parent names and details included',
      'Registry/issue numbers captured',
      'Official seals noted in translation',
      'Formatting mirrors original structure',
    ],
  },
  {
    id: 'marriage',
    title: 'Marriage Certificate',
    subtitle: 'Legal relationship proof',
    color: '#3B82F6',
    tint: '#EFF6FF',
    items: [
      'Both parties’ names fully translated',
      'Date and place of marriage confirmed',
      'Witness/officiant details included',
      'Registration authority name translated',
      'Annotations or marginal notes included',
      'Certified translator signature present',
    ],
  },
  {
    id: 'diploma',
    title: 'Diploma / Transcript',
    subtitle: 'Academic credentials',
    color: '#1E40AF',
    tint: '#EFF6FF',
    items: [
      'Institution name translated accurately',
      'Degree title and major verified',
      'Course names/grading terms clarified',
      'Dates and honors transcribed',
      'Grading scale or legend explained',
      'All pages and backsides covered',
    ],
  },
  {
    id: 'immigration',
    title: 'Immigration Forms',
    subtitle: 'Public application documents',
    color: '#0F4CC9',
    tint: '#EFF6FF',
    items: [
      'Personal data matches source exactly',
      'Official form titles translated',
      'Checkboxes/stamps described clearly',
      'Addresses and phone numbers preserved',
      'No untranslated handwritten notes remain',
      'Final review for completeness completed',
    ],
  },
];

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [user, setUser] = useState(null);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(DOCUMENTS[0].id);
  const [checked, setChecked] = useState({});

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOCUMENTS;
    return DOCUMENTS.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q) ||
        d.items.some((i) => i.toLowerCase().includes(q))
    );
  }, [query]);

  const selected = filteredDocs.find((d) => d.id === selectedId) || filteredDocs[0] || DOCUMENTS[0];

  const toggleItem = (docId, index) => {
    const key = ${docId}-;
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalItems = DOCUMENTS.reduce((sum, d) => sum + d.items.length, 0);
  const doneItems = DOCUMENTS.reduce((sum, d) => {
    return sum + d.items.filter((_, i) => checked[${d.id}-]).length;
  }, 0);
  const progress = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
  const selectedDone = selected.items.filter((_, i) => checked[${selected.id}-]).length;

  const resetAuth = () => {
    setAuthError('');
    setPassword('');
  };

  const handleLogin = () => {
    if (!email.trim() || !password.trim()) {
      setAuthError('Please enter your email and password.');
      return;
    }
    setUser({ name: name.trim() || 'Reviewer', email: email.trim() });
    setAuthError('');
    setScreen('main');
  };

  const handleSignUp = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setAuthError('Please fill in name, email, and password.');
      return;
    }
    setUser({ name: name.trim(), email: email.trim() });
    setAuthError('');
    setScreen('main');
  };

  if (screen === 'welcome') {
    return (
      <SafeAreaView style={styles.welcomeSafe}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
        <View style={styles.welcomePage}>
          <View style={styles.welcomeTop}>
            <View style={styles.welcomeBadge}>
              <Text style={styles.welcomeBadgeText}>Trusted document review</Text>
            </View>
          </View>

          <View style={styles.welcomeHero}>
            <View style={styles.logoWrap}>
              <View style={styles.logoOuter}>
                <View style={styles.logoInner}>
                  <Text style={styles.logoText}>TC</Text>
                </View>
              </View>
            </View>
            <Text style={styles.welcomeName}>TransCheck</Text>
            <Text style={styles.welcomeIntro}>
              Your simple checklist companion for accurate public document translations.
            </Text>
            <Text style={styles.welcomeSub}>
              Review passports, certificates, and official forms with confidence before submission.
            </Text>

            <View style={styles.featureList}>
              <Feature text="Clear checklists for common public documents" />
              <Feature text="Track progress and avoid missed details" />
              <Feature text="Professional, easy-to-use review flow" />
            </View>
          </View>

          <View style={styles.welcomeBottom}>
            <TouchableOpacity
              style={styles.getStartedBtn}
              activeOpacity={0.9}
              onPress={() => {
                resetAuth();
                setScreen('login');
              }}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </TouchableOpacity>
            <Text style={styles.welcomeFoot}>Accurate. Simple. Professional.</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (screen === 'login' || screen === 'register') {
    const isLogin = screen === 'login';
    return (
      <SafeAreaView style={styles.authSafe}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
        <ScrollView contentContainerStyle={styles.authPage} keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            style={styles.backLink}
            onPress={() => {
              resetAuth();
              setScreen('welcome');
            }}
          >
            <Text style={styles.backLinkText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.authHeader}>
            <View style={styles.authLogo}>
              <Text style={styles.authLogoText}>TC</Text>
            </View>
            <Text style={styles.authTitle}>{isLogin ? 'Welcome back' : 'Create account'}</Text>
            <Text style={styles.authSubtitle}>
              {isLogin
                ? 'Log in to continue your translation reviews.'
                : 'Sign up to start managing your translation checklists.'}
            </Text>
          </View>

          <View style={styles.authCard}>
            {!isLogin && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your name"
                  placeholderTextColor="#8A94A6"
                  style={styles.input}
                />
              </View>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email"
                placeholderTextColor="#8A94A6"
                style={styles.input}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="#8A94A6"
                style={styles.input}
                secureTextEntry
              />
            </View>

            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.9}
              onPress={isLogin ? handleLogin : handleSignUp}
            >
              <Text style={styles.primaryBtnText}>{isLogin ? 'Login' : 'Sign Up'}</Text>
            </TouchableOpacity>

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                {isLogin ? "Don't have an account? " : 'Already have an account? '}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  resetAuth();
                  setScreen(isLogin ? 'register' : 'login');
                }}
              >
                <Text style={styles.switchLink}>{isLogin ? 'Sign Up' : 'Login'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.authFoot}>TransCheck keeps your review workflow simple and organized.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F8FB" />
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Text style={styles.logoMarkText}>T</Text>
            </View>
            <View>
              <Text style={styles.brand}>TransCheck</Text>
              <Text style={styles.tagline}>Public document translation checklist</Text>
            </View>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{user?.name ? Hi,  : 'Professional review'}</Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroLabel}>Overall progress</Text>
              <Text style={styles.heroTitle}>{progress}% complete</Text>
              <Text style={styles.heroSub}>
                {doneItems} of {totalItems} checklist items verified across all documents.
              </Text>
            </View>
            <View style={styles.progressRing}>
              <Text style={styles.progressRingText}>{progress}%</Text>
            </View>
          </View>
          <View style={styles.track}>
            <View style={[styles.trackFill, { width: ${progress}% }]} />
          </View>
          <View style={styles.heroStats}>
            <Stat label="Documents" value={String(DOCUMENTS.length)} />
            <Stat label="Verified" value={String(doneItems)} />
            <Stat label="Remaining" value={String(totalItems - doneItems)} />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Document types</Text>
          <Text style={styles.sectionHint}>Select a document to review</Text>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search document or checklist item..."
          placeholderTextColor="#8A94A6"
          style={styles.search}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.docRow}>
          {filteredDocs.map((doc) => {
            const active = doc.id === selected.id;
            const docDone = doc.items.filter((_, i) => checked[${doc.id}-]).length;
            return (
              <TouchableOpacity
                key={doc.id}
                activeOpacity={0.85}
                onPress={() => setSelectedId(doc.id)}
                style={[
                  styles.docCard,
                  active && { borderColor: doc.color, backgroundColor: '#FFFFFF' },
                ]}
              >
                <View style={[styles.docIcon, { backgroundColor: doc.tint }]}>
                  <View style={[styles.docDot, { backgroundColor: doc.color }]} />
                </View>
                <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text>
                <Text style={styles.docMeta}>{docDone}/{doc.items.length} checked</Text>
                {active && <View style={[styles.activeBar, { backgroundColor: doc.color }]} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.checklistCard}>
          <View style={styles.checklistHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.checklistLabel}>Checklist</Text>
              <Text style={styles.checklistTitle}>{selected.title}</Text>
              <Text style={styles.checklistSub}>{selected.subtitle}</Text>
            </View>
            <View style={[styles.countPill, { backgroundColor: selected.tint }]}>
              <Text style={[styles.countPillText, { color: selected.color }]}>
                {selectedDone}/{selected.items.length}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {selected.items.map((item, index) => {
            const isDone = !!checked[${selected.id}-];
            return (
              <TouchableOpacity
                key={${selected.id}-}
                style={styles.itemRow}
                activeOpacity={0.8}
                onPress={() => toggleItem(selected.id, index)}
              >
                <View
                  style={[
                    styles.checkbox,
                    isDone && { backgroundColor: selected.color, borderColor: selected.color },
                  ]}
                >
                  {isDone && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemText, isDone && styles.itemTextDone]}>{item}</Text>
                </View>
              </TouchableOpacity>
            );
          })}

          <View style={styles.noteBox}>
            <Text style={styles.noteTitle}>Reviewer note</Text>
            <Text style={styles.noteText}>
              Confirm the translated document reflects the original meaning, format, and official details before submission.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>TransCheck • Built for accurate public document translation</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Feature({ text }) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Text style={styles.featureIconText}>✓</Text>
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F6F8FB' },
  page: { padding: 20, paddingBottom: 32 },
  welcomeSafe: { flex: 1, backgroundColor: '#F4F8FF' },
  welcomePage: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
    backgroundColor: '#F4F8FF',
  },
  welcomeTop: { alignItems: 'flex-start' },
  welcomeBadge: {
    backgroundColor: '#EAF2FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D6E6FF',
  },
  welcomeBadgeText: { color: '#1D4ED8', fontSize: 12, fontWeight: '700' },
  welcomeHero: { alignItems: 'center', paddingHorizontal: 8 },
  logoWrap: { marginBottom: 28 },
  logoOuter: {
    width: 120,
    height: 120,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E3ECFB',
  },
  logoInner: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#FFFFFF', fontSize: 34, fontWeight: '800', letterSpacing: 1 },
  welcomeName: {
    fontSize: 42,
    fontWeight: '800',
    color: '#102A56',
    letterSpacing: -1,
    marginBottom: 14,
    textAlign: 'center',
  },
  welcomeIntro: {
    fontSize: 18,
    lineHeight: 28,
    color: '#27406A',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 10,
  },
  welcomeSub: {
    fontSize: 15,
    lineHeight: 24,
    color: '#5E6F8D',
    textAlign: 'center',
    marginBottom: 28,
    maxWidth: 320,
  },
  featureList: { width: '100%', gap: 14, marginTop: 4 },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EDF8',
  },
  featureIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#EAF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureIconText: { color: '#1D4ED8', fontSize: 14, fontWeight: '800' },
  featureText: { flex: 1, fontSize: 14, color: '#334A70', lineHeight: 20, fontWeight: '500' },
  welcomeBottom: { paddingTop: 24 },
  getStartedBtn: {
    backgroundColor: '#1D4ED8',
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  getStartedText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },
  welcomeFoot: { marginTop: 16, textAlign: 'center', color: '#6B7C99', fontSize: 13, fontWeight: '500' },

  authSafe: { flex: 1, backgroundColor: '#F4F8FF' },
  authPage: { padding: 24, paddingBottom: 32, flexGrow: 1 },
  backLink: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 10 },
  backLinkText: { color: '#1D4ED8', fontSize: 14, fontWeight: '700' },
  authHeader: { alignItems: 'center', marginBottom: 24, marginTop: 10 },
  authLogo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  authLogoText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  authTitle: { fontSize: 30, fontWeight: '800', color: '#102A56', marginBottom: 8, textAlign: 'center' },
  authSubtitle: { fontSize: 15, color: '#5E6F8D', textAlign: 'center', lineHeight: 22, maxWidth: 300 },
  authCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E3EAF5',
    shadowColor: '#1A2B4C',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  fieldGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: '#24344A', marginBottom: 8 },
  input: {
    backgroundColor: '#F8FAFD',
    borderWidth: 1,
    borderColor: '#D9E5F5',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 15,
    color: '#142033',
  },
  errorText: { color: '#DC2626', fontSize: 13, marginBottom: 12, fontWeight: '500' },
  primaryBtn: {
    backgroundColor: '#1D4ED8',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' },
  switchText: { color: '#5E6F8D', fontSize: 14 },
  switchLink: { color: '#1D4ED8', fontSize: 14, fontWeight: '700' },
  authFoot: { marginTop: 22, textAlign: 'center', color: '#6B7C99', fontSize: 13, lineHeight: 20 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    gap: 12,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  brand: { fontSize: 26, fontWeight: '800', color: '#142033', letterSpacing: -0.5 },
  tagline: { fontSize: 13, color: '#6B778C', marginTop: 2 },
  badge: {
    backgroundColor: '#EDF4FF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D7E6FF',
  },
  badgeText: { color: '#1D4ED8', fontSize: 11, fontWeight: '700' },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E7EBF2',
    shadowColor: '#1A2B4C',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  heroTitle: { fontSize: 30, fontWeight: '800', color: '#142033', marginBottom: 6, letterSpacing: -0.5 },
  heroSub: { fontSize: 14, color: '#5F6C80', lineHeight: 20, paddingRight: 8 },
  progressRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F1F6FF',
    borderWidth: 6,
    borderColor: '#CFE0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRingText: { fontSize: 16, fontWeight: '800', color: '#1D4ED8' },
  track: { height: 10, backgroundColor: '#EDF1F6', borderRadius: 999, marginTop: 18, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: '#2F6BFF', borderRadius: 999 },
  heroStats: { flexDirection: 'row', marginTop: 18, gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEF2F7',
  },
  statValue: { fontSize: 20, fontWeight: '800', color: '#142033' },
  statLabel: { fontSize: 12, color: '#6B778C', marginTop: 4, fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#142033' },
  sectionHint: { fontSize: 12, color: '#6B778C', fontWeight: '500' },
  search: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 14,
    color: '#142033',
    marginBottom: 14,
  },
  docRow: { paddingBottom: 6, gap: 12 },
  docCard: {
    width: 150,
    backgroundColor: '#FBFCFE',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E6EBF2',
    marginRight: 12,
    minHeight: 118,
  },
  docIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  docDot: { width: 12, height: 12, borderRadius: 6 },
  docTitle: { fontSize: 15, fontWeight: '700', color: '#1C2A3A', marginBottom: 4 },
  docMeta: { fontSize: 12, color: '#6B778C', fontWeight: '500' },
  activeBar: { position: 'absolute', bottom: 10, left: 14, right: 14, height: 3, borderRadius: 999 },
  checklistCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#E7EBF2',
    shadowColor: '#1A2B4C',
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  checklistHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  checklistLabel: { fontSize: 12, fontWeight: '700', color: '#6B778C', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  checklistTitle: { fontSize: 24, fontWeight: '800', color: '#142033', marginBottom: 4 },
  checklistSub: { fontSize: 14, color: '#5F6C80' },
  countPill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  countPillText: { fontSize: 13, fontWeight: '800' },
  divider: { height: 1, backgroundColor: '#EDF1F5', marginVertical: 16 },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, gap: 14, borderBottomWidth: 1, borderBottomColor: '#F2F5F9' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#C9D5E3',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkmark: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', lineHeight: 16 },
  itemText: { fontSize: 15, color: '#24344A', lineHeight: 22, flex: 1 },
  itemTextDone: { color: '#7A8699', textDecorationLine: 'line-through' },
  noteBox: { marginTop: 18, backgroundColor: '#F7FAFC', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#EDF2F7' },
  noteTitle: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 4 },
  noteText: { fontSize: 13, color: '#64748B', lineHeight: 19 },
  footer: { textAlign: 'center', color: '#7B8798', fontSize: 12, marginTop: 20, fontWeight: '500' },
});
