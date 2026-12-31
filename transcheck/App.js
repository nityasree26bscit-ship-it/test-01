import React, { useMemo, useState } from 'react';
import { Alert, SafeAreaView, View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, StatusBar, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';
import { shareAsync } from 'expo-sharing';
import 'expo-sqlite/localStorage/install';

const SAVED_CHECKLISTS_KEY = 'transcheck.savedChecklists';
const DISMISSED_NOTIFICATIONS_KEY = 'transcheck.dismissedNotifications';
const LANGUAGE_KEY = 'transcheck.languageCode';
const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const confirmAction = (title, message, onConfirm, buttonLabel = 'Confirm') => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: buttonLabel, style: 'destructive', onPress: onConfirm },
  ]);
};

const LANGUAGES = [
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', group: 'Indian' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', group: 'Indian' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', group: 'Indian' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', group: 'Indian' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', group: 'Indian' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', group: 'Indian' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', group: 'Indian' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', group: 'Indian' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', group: 'Indian' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', group: 'Indian' },
  { code: 'ur', name: 'Urdu', native: 'اردو', group: 'Indian' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', group: 'Indian' },
  { code: 'en', name: 'English', native: 'English', group: 'International' },
  { code: 'es', name: 'Spanish', native: 'Español', group: 'International' },
  { code: 'fr', name: 'French', native: 'Français', group: 'International' },
  { code: 'de', name: 'German', native: 'Deutsch', group: 'International' },
  { code: 'ar', name: 'Arabic', native: 'العربية', group: 'International' },
  { code: 'zh', name: 'Chinese', native: '中文', group: 'International' },
  { code: 'ja', name: 'Japanese', native: '日本語', group: 'International' },
  { code: 'ko', name: 'Korean', native: '한국어', group: 'International' },
  { code: 'pt', name: 'Portuguese', native: 'Português', group: 'International' },
  { code: 'ru', name: 'Russian', native: 'Русский', group: 'International' },
  { code: 'it', name: 'Italian', native: 'Italiano', group: 'International' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands', group: 'International' },
];

const CATEGORIES = [
  { id: 'birth', title: 'Birth Certificate', subtitle: 'Civil registration & birth records', icon: '✦', color: '#2563EB', tint: '#EFF6FF', docIds: ['birth'] },
  { id: 'marriage', title: 'Marriage Certificate', subtitle: 'Marriage & relationship proof', icon: '♡', color: '#7C3AED', tint: '#F5F3FF', docIds: ['marriage'] },
  { id: 'education', title: 'Educational Certificates', subtitle: 'Diplomas, degrees & transcripts', icon: '◆', color: '#B45309', tint: '#FFFBEB', docIds: ['diploma'] },
];

const DOCUMENTS = [
  { id: 'passport', title: 'Passport', subtitle: 'Identity & travel document', color: '#1D4ED8', tint: '#EFF6FF', items: ['Source document is clear and complete','Names match spelling on official ID','Dates follow target country format','Passport number transcribed accurately','Stamps and endorsements translated','Translator certification statement included'] },
  { id: 'birth', title: 'Birth Certificate', subtitle: 'Civil registration record', color: '#2563EB', tint: '#EFF6FF', items: ['Full legal name translated correctly','Place and date of birth verified','Parent names and details included','Registry/issue numbers captured','Official seals noted in translation','Formatting mirrors original structure'] },
  { id: 'marriage', title: 'Marriage Certificate', subtitle: 'Legal relationship proof', color: '#3B82F6', tint: '#EFF6FF', items: ['Both parties’ names fully translated','Date and place of marriage confirmed','Witness/officiant details included','Registration authority name translated','Annotations or marginal notes included','Certified translator signature present'] },
  { id: 'diploma', title: 'Diploma / Transcript', subtitle: 'Academic credentials', color: '#1E40AF', tint: '#EFF6FF', items: ['Institution name translated accurately','Degree title and major verified','Course names/grading terms clarified','Dates and honors transcribed','Grading scale or legend explained','All pages and backsides covered'] },
  { id: 'immigration', title: 'Immigration Forms', subtitle: 'Public application documents', color: '#0F4CC9', tint: '#EFF6FF', items: ['Personal data matches source exactly','Official form titles translated','Checkboxes/stamps described clearly','Addresses and phone numbers preserved','No untranslated handwritten notes remain','Final review for completeness completed'] },
];

const DOC_INFO = {
  passport: {
    purpose: 'A passport proves who you are and which country you belong to. It is used for travel, identity checks, and official applications.',
    requirements: [
      'Translate every page that has stamps, notes, or writing.',
      'Keep names, numbers, and dates exactly as shown in the original.',
      'Use the same spelling for names as in other official papers.',
      'If there is a seal or stamp, mention it clearly in the translation.',
    ],
  },
  birth: {
    purpose: 'A birth certificate is an official record of a person\'s birth. It is used to prove identity, age, and family details.',
    requirements: [
      'Translate the full name, date of birth, and place of birth clearly.',
      'Include parents\' names and any registration numbers.',
      'Do not skip seals, stamps, or small notes from the office.',
      'Keep the layout easy to read and close to the original.',
    ],
  },
  marriage: {
    purpose: 'A marriage certificate is an official proof that two people are legally married. It is often needed for visas, name changes, and family records.',
    requirements: [
      'Translate both names exactly as written in the original.',
      'Include the date, place, and registration details of the marriage.',
      'Translate the names of witnesses or the officiant if they appear.',
      'Make sure any stamps or notes are also explained in the translation.',
    ],
  },
  diploma: {
    purpose: 'A diploma or transcript shows your education, grades, and qualifications. It is used for jobs, admissions, and visa or licensing applications.',
    requirements: [
      'Translate the school name, degree name, and course titles accurately.',
      'Keep grades, dates, and honors exactly as they appear.',
      'Explain grading terms or scales if they may be unclear.',
      'Include all pages, including the back side if it has information.',
    ],
  },
  immigration: {
    purpose: 'Immigration forms are official papers used for visa, residency, or citizenship requests. They help authorities understand your personal and legal details.',
    requirements: [
      'Copy all names, addresses, and numbers exactly as in the original.',
      'Translate form titles, questions, and official labels clearly.',
      'Describe stamps, checkmarks, and handwritten notes.',
      'Check that nothing is left untranslated before submitting.',
    ],
  },
};

const ELIGIBILITY_ITEMS = [
  { id: 'original', title: 'Original or clear copy available', desc: 'You have the original document or a clear, official copy.' },
  { id: 'legible', title: 'Document is clear and readable', desc: 'Names, dates, stamps, and text can be read easily.' },
  { id: 'supported', title: 'Supported public document', desc: 'It is a passport, birth/marriage certificate, diploma/transcript, or immigration form.' },
  { id: 'complete', title: 'All pages included', desc: 'Every page is included, including the back side if it has details.' },
  { id: 'language', title: 'Target language selected', desc: 'You know the language the document needs to be translated into.' },
  { id: 'purpose', title: 'Purpose of translation known', desc: 'You know where the translation will be used (visa, school, job, or records).' },
];

const REQUIRED_DOCUMENTS = [
  { id: 'passport', title: 'Passport or Government ID', desc: 'Valid photo identity document for the person named in the translation.' },
  { id: 'birth', title: 'Birth Certificate', desc: 'Official civil record showing full name, date, and place of birth.' },
  { id: 'marriage', title: 'Marriage Certificate', desc: 'Official proof of marriage, when family or spouse details are involved.' },
  { id: 'education', title: 'Educational Certificates & Transcripts', desc: 'Degrees, diplomas, mark sheets, and academic records to be translated.' },
  { id: 'immigration', title: 'Immigration / Visa Forms', desc: 'Completed government application forms and official paperwork.' },
  { id: 'address', title: 'Proof of Address', desc: 'Recent utility bill, bank statement, or residence certificate.' },
  { id: 'supporting', title: 'Supporting Official Letters', desc: 'Notices, invitations, or requests that explain the translation need.' },
  { id: 'certification', title: 'Translator Certification Statement', desc: 'Signed statement confirming the accuracy and completeness of the translation.' },
];

const TRANSLATION_RULES = [
  { title: 'Keep the exact meaning', desc: 'Translate what the original says. Do not add, remove, or change any information.' },
  { title: 'Copy names, dates, and numbers', desc: 'Write names, ID numbers, dates, and amounts exactly as they appear in the original.' },
  { title: 'Translate every page', desc: 'Include all pages, stamps, seals, signatures, and notes, including the back side if it has writing.' },
  { title: 'Follow the original layout', desc: 'Keep headings, tables, and the order of fields close to the original document.' },
  { title: 'Use the requested language', desc: 'Translate into the language asked for by the office, school, or visa center.' },
  { title: 'Use clear, simple wording', desc: 'Write in standard language that any reader can understand, without unexplained shortcuts.' },
];

const CERTIFIED_INFO = {
  what: 'A certified translation comes with a signed statement from the translator. It confirms that the translation is complete and accurate.',
  when: 'It is usually needed for visas, immigration, courts, universities, licensing, and other official submissions.',
  includes: [
    'A signed statement saying the translation is accurate and complete.',
    'The translator\'s full name, signature, and the date of translation.',
    'Contact details or translator ID, if the receiving office asks for them.',
    'A copy of the original document attached to the translation.',
    'An official stamp or notary seal, only if the office asks for one.',
  ],
};

const VERIFICATION_STEPS = [
  { id: 'certificate', title: 'Check the signed certificate', desc: 'Make sure the translator\'s statement, signature, and date are included.' },
  { id: 'details', title: 'Compare names and numbers', desc: 'Check that names, dates, ID numbers, and places match the original document.' },
  { id: 'completeness', title: 'Check that nothing is missing', desc: 'Confirm every page, stamp, seal, and handwritten note is covered.' },
  { id: 'rules', title: 'Confirm office requirements', desc: 'Ask the receiving office if they need notarization, attestation, or a set format.' },
  { id: 'copies', title: 'Keep copies for your records', desc: 'Save a copy of the original and the certified translation before submitting.' },
];

const SERVICE_CATEGORIES = [
  {
    id: 'identity',
    title: 'Identity & travel documents',
    subtitle: 'Passports, national IDs, and civil records',
    icon: '▤',
    color: '#1D4ED8',
    tint: '#EAF2FF',
    services: [
      { title: 'Passport translation', desc: 'Translate identity pages, stamps, endorsements, and visa notes while keeping names, dates, and passport numbers exact.' },
      { title: 'Birth certificate translation', desc: 'Translate full names, date and place of birth, parents\' details, registration numbers, and official seals.' },
      { title: 'Marriage certificate translation', desc: 'Translate both parties\' names, marriage date and place, witnesses or officiant, and registration annotations.' },
    ],
    procedure: [
      'Provide a clear scan or copy of every page, including stamps and back sides.',
      'Confirm the target language and the office that will receive the translation.',
      'Verify names, dates, and numbers against the official ID before finalizing.',
      'Attach the signed translator certification statement when required.',
    ],
  },
  {
    id: 'education',
    title: 'Educational documents',
    subtitle: 'Diplomas, degrees, and transcripts',
    icon: '✦',
    color: '#B45309',
    tint: '#FFFBEB',
    services: [
      { title: 'Diploma & degree translation', desc: 'Translate institution names, degree titles, majors, honors, and dates exactly as printed.' },
      { title: 'Transcript & mark sheet translation', desc: 'Translate course names, grades, credits, and any grading scale or legend on the record.' },
    ],
    procedure: [
      'Include all pages and back sides that carry grades, notes, or seals.',
      'Supply the grading scale or legend if the receiving institution asks for it.',
      'Keep course titles, dates, and grades in the same order as the original.',
      'Request certification if the school, employer, or visa office requires it.',
    ],
  },
  {
    id: 'immigration',
    title: 'Immigration & official forms',
    subtitle: 'Visa, residency, and government paperwork',
    icon: '✓',
    color: '#047857',
    tint: '#ECFDF5',
    services: [
      { title: 'Immigration & visa form translation', desc: 'Translate form titles, questions, labels, checkboxes, stamps, and handwritten notes without altering personal data.' },
      { title: 'Supporting official letters', desc: 'Translate notices, invitations, and requests that explain the purpose of the application.' },
    ],
    procedure: [
      'Submit completed forms and supporting letters together for consistency.',
      'Copy names, addresses, phone numbers, and ID numbers exactly as shown.',
      'Describe stamps, checkmarks, and handwritten notes clearly.',
      'Check the receiving office\'s format, notarization, or attestation rules.',
    ],
  },
];

const SERVICE_STEPS = [
  { title: 'Submit your documents', desc: 'Share clear copies of every page and tell us the target language and purpose.' },
  { title: 'Confirm requirements', desc: 'Check eligibility, required documents, and any office-specific formatting rules.' },
  { title: 'Verify the translation', desc: 'Compare names, dates, numbers, seals, and layout against the original document.' },
  { title: 'Receive certified copy', desc: 'Get the signed certification statement and keep copies of the original and translation.' },
];

const FAQ_ITEMS = [
  {
    id: 'what-is',
    category: 'General',
    question: 'What is TransCheck?',
    answer: 'TransCheck is a self-check helper for public document translation. It guides you through eligibility, required documents, checklists, certification, and final review before submission.',
  },
  {
    id: 'documents',
    category: 'Documents',
    question: 'Which documents are supported?',
    answer: 'Passports, birth certificates, marriage certificates, diplomas and transcripts, immigration forms, and supporting official letters. Open Document Categories or Documents to browse them.',
  },
  {
    id: 'language',
    category: 'Documents',
    question: 'How do I choose the target language?',
    answer: 'Open Language Selection from Home or Profile and pick from Indian and international languages. Confirm the exact language required by the office receiving your translation.',
  },
  {
    id: 'certified',
    category: 'Certification',
    question: 'What is a certified translation?',
    answer: 'It is a translation with a signed statement from the translator confirming the translation is complete and accurate. It includes the translator name, signature, and date, and is often required for visas, schools, and official submissions.',
  },
  {
    id: 'checklist-vs-assessment',
    category: 'General',
    question: 'What is the difference between the Checklist and the Assessment?',
    answer: 'The Checklist lets you verify individual tasks for each document type. The Assessment confirms wider requirements and shows an overall summary score. Missing Actions and Priority Checklist collect everything still left to do.',
  },
  {
    id: 'saved-copy',
    category: 'General',
    question: 'Can I save or download my checklist?',
    answer: 'Yes. Open Save Checklist from Home to store completed and pending tasks on this device, restore a saved copy, or download a PDF of completed tasks and pending requirements.',
  },
  {
    id: 'notifications',
    category: 'General',
    question: 'How do notifications work?',
    answer: 'Reminders are generated automatically from pending checklist activities and incomplete requirements. They appear in the notification bell and Notifications screen, and clear as you complete items.',
  },
  {
    id: 'privacy',
    category: 'Account',
    question: 'Where is my data stored?',
    answer: 'Your checklists, saved copies, and support requests are stored locally on this device. Logging out clears your current checklist progress; saved copies remain on the device until deleted.',
  },
];

const FAQ_CATEGORIES = ['All', 'General', 'Documents', 'Certification', 'Account'];

const SUPPORT_REQUESTS_KEY = 'transcheck.supportRequests';
const USER_PROFILE_KEY = 'transcheck.userProfile';
const SETTINGS_KEY = 'transcheck.settings';
const DEFAULT_SETTINGS = {
  checklistReminders: true,
  requirementReminders: true,
  priorityReminders: true,
  showEmail: true,
  saveHistory: true,
};

const PROCESS_GUIDE = [
  {
    id: 'prepare',
    title: 'Prepare your document',
    icon: '▤',
    color: '#1D4ED8',
    tint: '#EAF2FF',
    short: 'Gather a clear, complete copy of every page.',
    steps: [
      'Collect the original document or a clear, readable copy.',
      'Include every page, including the back side if it has writing.',
      'Check that names, dates, stamps, and seals can be read easily.',
    ],
  },
  {
    id: 'language',
    title: 'Choose the target language',
    icon: '◎',
    color: '#6D4CC2',
    tint: '#F5F1FF',
    short: 'Confirm the language the receiving office asks for.',
    steps: [
      'Pick the language from the Language Selection screen.',
      'Ask the office, school, or visa center which language they accept.',
      'Note if they need a specific spelling or format for names.',
    ],
  },
  {
    id: 'checklist',
    title: 'Run the checklist',
    icon: '☑',
    color: '#047857',
    tint: '#ECFDF5',
    short: 'Verify each item for your document type.',
    steps: [
      'Open the Translation Checklist and select your document type.',
      'Tap each item as you confirm it against the original.',
      'Review Missing Actions and Priority Checklist for anything left.',
    ],
  },
  {
    id: 'translate',
    title: 'Translate accurately',
    icon: '✎',
    color: '#C2650A',
    tint: '#FFF5EA',
    short: 'Keep names, numbers, and layout true to the original.',
    steps: [
      'Copy names, dates, ID numbers, and amounts exactly as printed.',
      'Describe stamps, seals, signatures, and handwritten notes.',
      'Keep headings, tables, and field order close to the original.',
    ],
  },
  {
    id: 'certify',
    title: 'Certify the translation',
    icon: '✓',
    color: '#047857',
    tint: '#ECFDF5',
    short: 'Add the signed translator statement when needed.',
    steps: [
      'Include a signed statement confirming accuracy and completeness.',
      'Check that the translator name, signature, and date are present.',
      'Ask if the office needs notarization, attestation, or a stamp.',
    ],
  },
  {
    id: 'submit',
    title: 'Review and submit',
    icon: '↑',
    color: '#1D4ED8',
    tint: '#EAF2FF',
    short: 'Do a final check and keep copies for your records.',
    steps: [
      'Compare every page, stamp, and note with the original.',
      'Use the Assessment Summary to confirm nothing is missing.',
      'Save a copy of both the original and the certified translation.',
    ],
  },
];

const ASSESSMENT_SECTIONS = [
  {
    id: 'readiness',
    title: 'Document readiness',
    subtitle: 'Source document checks',
    icon: '▤',
    color: '#1D4ED8',
    tint: '#EAF2FF',
    items: [
      { id: 'copy', title: 'Original or clear copy available', desc: 'The source document is complete and easy to read.' },
      { id: 'pages', title: 'All pages included', desc: 'Every page and back side with writing is available.' },
      { id: 'type', title: 'Supported public document', desc: 'Passport, certificate, diploma/transcript, or immigration form.' },
      { id: 'language', title: 'Target language confirmed', desc: 'You know the language required by the receiving office.' },
    ],
  },
  {
    id: 'accuracy',
    title: 'Translation accuracy',
    subtitle: 'Content and formatting checks',
    icon: '✓',
    color: '#047857',
    tint: '#ECFDF5',
    items: [
      { id: 'details', title: 'Names, dates, and numbers match exactly', desc: 'Spelling and figures match the source and official ID.' },
      { id: 'complete', title: 'Nothing left untranslated', desc: 'Stamps, seals, signatures, and handwritten notes are covered.' },
      { id: 'layout', title: 'Original layout preserved', desc: 'Headings, tables, and field order follow the original.' },
      { id: 'meaning', title: 'Meaning reviewed', desc: 'The translation says exactly what the original says.' },
    ],
  },
  {
    id: 'submission',
    title: 'Certification & submission',
    subtitle: 'Final requirements before sending',
    icon: '✦',
    color: '#C2650A',
    tint: '#FFF5EA',
    items: [
      { id: 'certificate', title: 'Certified statement included', desc: 'Signed translator statement with name, signature, and date.' },
      { id: 'office', title: 'Office requirements confirmed', desc: 'Checked if notarization, attestation, or a set format is needed.' },
      { id: 'files', title: 'Accepted file format ready', desc: 'PDF, JPG, or PNG copy is selected for upload.' },
      { id: 'copies', title: 'Copies saved for your records', desc: 'Original and certified translation copies are kept.' },
    ],
  },
];

const PRIORITY_META = {
  High: { order: 0, label: 'High priority', hint: 'Complete these first', color: '#DC2626', tint: '#FEE2E2', badge: 'HIGH' },
  Medium: { order: 1, label: 'Medium priority', hint: 'Finish next', color: '#C2650A', tint: '#FFF3E4', badge: 'MED' },
  Low: { order: 2, label: 'Low priority', hint: 'Finish when ready', color: '#1D4ED8', tint: '#EAF2FF', badge: 'LOW' },
};

const getActionPriority = (action) => {
  const text = (action.title || '').toLowerCase();
  if (action.kind === 'required') {
    return ['passport', 'birth', 'certification'].includes(action.id) ? 'High' : ['education', 'immigration', 'marriage', 'address'].includes(action.id) ? 'Medium' : 'Low';
  }
  if (action.kind === 'eligibility') {
    return ['original', 'legible', 'supported', 'complete'].includes(action.id) ? 'High' : 'Medium';
  }
  if (text.includes('certif') || text.includes('signature') || text.includes('name') || text.includes('number') || text.includes('date') || text.includes('passport') || text.includes('exact') || text.includes('personal data')) return 'High';
  if (text.includes('seal') || text.includes('stamp') || text.includes('page') || text.includes('layout') || text.includes('format') || text.includes('note') || text.includes('handwritten') || text.includes('address') || text.includes('phone') || text.includes('witness') || text.includes('authority') || text.includes('grading') || text.includes('translat')) return 'Medium';
  return 'Low';
};

const getMissingActionInstruction = (title) => {
  const t = (title || '').toLowerCase();
  if (t.includes('name')) return 'Compare each name letter by letter with the official ID and keep the same spelling everywhere.';
  if (t.includes('date')) return 'Check the day, month, and year against the original and use the requested date format.';
  if (t.includes('number') || t.includes('passport')) return 'Copy every number exactly as printed, without adding or removing digits.';
  if (t.includes('seal') || t.includes('stamp')) return 'Describe each seal or stamp in the translation or add a clear note beside it.';
  if (t.includes('certif') || t.includes('signature') || t.includes('translator')) return 'Ask the translator for a signed certification statement with the date and contact details.';
  if (t.includes('page') || t.includes('all ')) return 'Check every page, including the back side, so nothing is left out.';
  if (t.includes('format') || t.includes('layout')) return 'Keep headings, tables, and the field order close to the original document.';
  if (t.includes('address') || t.includes('phone')) return 'Preserve addresses and phone numbers exactly as written in the source.';
  if (t.includes('handwritten') || t.includes('note')) return 'Read any handwritten notes carefully and include their meaning in the translation.';
  if (t.includes('language')) return 'Confirm the required target language with the office receiving the document.';
  return 'Open the original document, verify this detail, then confirm the item in its checklist.';
};

export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_PROFILE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? { name: parsed.name || 'Reviewer', email: parsed.email || '' } : null;
    } catch (_error) {
      return null;
    }
  });
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(DOCUMENTS[0].id);
  const [checked, setChecked] = useState({});
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [requiredDocId, setRequiredDocId] = useState('birth');
  const [languageCode, setLanguageCodeState] = useState(() => {
    try {
      const code = localStorage.getItem(LANGUAGE_KEY);
      return LANGUAGES.some((l) => l.code === code) ? code : 'en';
    } catch (_error) {
      return 'en';
    }
  });
  const [langGroup, setLangGroup] = useState('All');
  const [langQuery, setLangQuery] = useState('');
  const [eligibility, setEligibility] = useState({});
  const [requiredDocs, setRequiredDocs] = useState({});
  const [requiredFilter, setRequiredFilter] = useState('All');
  const [verificationChecks, setVerificationChecks] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploadError, setUploadError] = useState('');
  const [assessmentAnswers, setAssessmentAnswers] = useState({});
  const [assessmentTab, setAssessmentTab] = useState('requirements');
  const [missingFilter, setMissingFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [serviceId, setServiceId] = useState(SERVICE_CATEGORIES[0].id);
  const [guideStep, setGuideStep] = useState(0);
  const [notificationFilter, setNotificationFilter] = useState('All');
  const [dismissedNotifications, setDismissedNotifications] = useState(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_NOTIFICATIONS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  });
  const [savedChecklists, setSavedChecklists] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_CHECKLISTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  });
  const [saveTab, setSaveTab] = useState('save');
  const [saveName, setSaveName] = useState('');
  const [saveType, setSaveType] = useState('Both');
  const [saveStatus, setSaveStatus] = useState('');
  const [expandedSavedId, setExpandedSavedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState('All');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [serviceQuery, setServiceQuery] = useState('');
  const [helpQuery, setHelpQuery] = useState('');
  const [faqCategory, setFaqCategory] = useState('All');
  const [expandedFaqId, setExpandedFaqId] = useState(null);
  const [showSupportForm, setShowSupportForm] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportStatus, setSupportStatus] = useState('');
  const [supportRequests, setSupportRequests] = useState(() => {
    try {
      const raw = localStorage.getItem(SUPPORT_REQUESTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileStatus, setProfileStatus] = useState('');
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? { ...DEFAULT_SETTINGS, ...parsed } : { ...DEFAULT_SETTINGS };
    } catch (_error) {
      return { ...DEFAULT_SETTINGS };
    }
  });

  const selectedCategory = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
  const categoryDocuments = DOCUMENTS.filter((d) => selectedCategory.docIds.includes(d.id));
  const requiredDoc = DOCUMENTS.find((d) => d.id === requiredDocId) || DOCUMENTS[1];
  const selectedLanguage = LANGUAGES.find((l) => l.code === languageCode) || LANGUAGES[12];
  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    return LANGUAGES.filter((l) => (langGroup === 'All' || l.group === langGroup) && (!q || l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q)));
  }, [langGroup, langQuery]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DOCUMENTS;
    return DOCUMENTS.filter((d) => d.title.toLowerCase().includes(q) || d.subtitle.toLowerCase().includes(q) || d.items.some((i) => i.toLowerCase().includes(q)));
  }, [query]);
  const selected = filteredDocs.find((d) => d.id === selectedId) || filteredDocs[0] || DOCUMENTS[0];

  const categoryResults = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter((cat) => {
      const docs = DOCUMENTS.filter((d) => cat.docIds.includes(d.id));
      return [cat.title, cat.subtitle, ...docs.map((d) => d.title), ...docs.map((d) => d.subtitle)]
        .some((text) => text.toLowerCase().includes(q));
    });
  }, [categoryQuery]);
  const serviceResults = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase();
    if (!q) return SERVICE_CATEGORIES;
    return SERVICE_CATEGORIES.filter((cat) => [cat.title, cat.subtitle, ...cat.services.map((s) => `${s.title} ${s.desc}`), ...cat.procedure]
      .some((text) => text.toLowerCase().includes(q)));
  }, [serviceQuery]);
  const searchIndex = useMemo(() => [
    ...CATEGORIES.map((cat) => {
      const docs = DOCUMENTS.filter((d) => cat.docIds.includes(d.id));
      return {
        key: `category-${cat.id}`,
        scope: 'Categories',
        icon: cat.icon,
        color: cat.color,
        tint: cat.tint,
        title: cat.title,
        subtitle: cat.subtitle,
        keywords: [cat.title, cat.subtitle, ...docs.map((d) => d.title), ...docs.map((d) => d.subtitle)].join(' ').toLowerCase(),
        screen: 'categories',
        targetId: cat.id,
      };
    }),
    ...SERVICE_CATEGORIES.map((cat) => ({
      key: `service-${cat.id}`,
      scope: 'Services',
      icon: cat.icon,
      color: cat.color,
      tint: cat.tint,
      title: cat.title,
      subtitle: cat.subtitle,
      keywords: [cat.title, cat.subtitle, ...cat.services.map((s) => `${s.title} ${s.desc}`), ...cat.procedure].join(' ').toLowerCase(),
      screen: 'serviceInformation',
      targetId: cat.id,
    })),
  ], []);
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return searchIndex.filter((item) => (searchScope === 'All' || item.scope === searchScope) && (!q || item.keywords.includes(q)));
  }, [searchIndex, searchQuery, searchScope]);
  const openSearchResult = (item) => {
    if (item.scope === 'Categories') { setCategoryQuery(''); setCategoryId(item.targetId); setRequiredDocId(CATEGORIES.find((c) => c.id === item.targetId)?.docIds[0] || 'birth'); }
    if (item.scope === 'Services') { setServiceQuery(''); setServiceId(item.targetId); }
    setScreen(item.screen);
  };
  const filteredFaqs = useMemo(() => {
    const q = helpQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => (faqCategory === 'All' || item.category === faqCategory)
      && (!q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)));
  }, [faqCategory, helpQuery]);
  const submitSupportRequest = () => {
    if (!supportSubject.trim() || !supportMessage.trim()) {
      setSupportStatus('Please enter both a subject and a message.');
      return;
    }
    const request = {
      id: `TC-${makeId().slice(-6).toUpperCase()}`,
      subject: supportSubject.trim(),
      message: supportMessage.trim(),
      name: user?.name || 'Reviewer',
      email: settings.showEmail ? (user?.email || 'No email provided') : 'Hidden by privacy setting',
      createdAt: new Date().toLocaleString(),
    };
    const next = [request, ...supportRequests];
    try {
      localStorage.setItem(SUPPORT_REQUESTS_KEY, JSON.stringify(next));
    } catch (_error) {
      setSupportStatus('Could not save your request on this device. Please try again.');
      return;
    }
    setSupportRequests(next);
    setSupportSubject('');
    setSupportMessage('');
    setShowSupportForm(false);
    setSupportStatus(`Request ${request.id} submitted. Keep this reference number for your records.`);
  };
  const startEditingProfile = () => {
    setProfileName(user?.name || name || '');
    setProfileEmail(user?.email || email || '');
    setProfileStatus('');
    setEditingProfile(true);
  };
  const handleSaveProfile = () => {
    if (!profileName.trim()) { setProfileStatus('Please enter your name.'); return; }
    if (!profileEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileEmail.trim())) { setProfileStatus('Please enter a valid email address.'); return; }
    const nextUser = { name: profileName.trim(), email: profileEmail.trim() };
    setUser(nextUser);
    setName(nextUser.name);
    setEmail(nextUser.email);
    saveUserProfile(nextUser);
    setEditingProfile(false);
    setProfileStatus('Profile updated successfully.');
  };
  const setLanguageCode = (code) => {
    setLanguageCodeState(code);
    try { localStorage.setItem(LANGUAGE_KEY, code); } catch (_error) {}
  };
  const updateSetting = (key, value) => {
    const next = { ...settings, [key]: value };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch (_error) {}
    setSettings(next);
  };
  const clearChecklistHistory = () => {
    confirmAction('Clear saved checklists', 'Delete all saved checklist copies stored on this device?', () => {
      try { localStorage.removeItem(SAVED_CHECKLISTS_KEY); } catch (_error) {}
      setSavedChecklists([]);
      setExpandedSavedId(null);
      setSaveStatus('All saved checklists were deleted.');
    }, 'Delete');
  };
  const clearSupportHistory = () => {
    confirmAction('Clear support requests', 'Delete all support requests stored on this device?', () => {
      try { localStorage.removeItem(SUPPORT_REQUESTS_KEY); } catch (_error) {}
      setSupportRequests([]);
      setSupportStatus('All support requests were deleted.');
    }, 'Delete');
  };
  const toggleItem = (docId, index) => { const key = `${docId}-${index}`; setChecked((p) => ({ ...p, [key]: !p[key] })); };
  const totalItems = DOCUMENTS.reduce((s, d) => s + d.items.length, 0);
  const doneItems = DOCUMENTS.reduce((s, d) => s + d.items.filter((_, i) => checked[`${d.id}-${i}`]).length, 0);
  const progress = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
  const remainingItems = totalItems - doneItems;
  const progressTasks = DOCUMENTS.flatMap((doc) => doc.items.map((text, index) => ({
    key: `${doc.id}-${index}`,
    docId: doc.id,
    index,
    docTitle: doc.title,
    title: text,
    done: !!checked[`${doc.id}-${index}`],
  })));
  const completedProgressTasks = progressTasks.filter((task) => task.done);
  const remainingProgressTasks = progressTasks.filter((task) => !task.done);
  const selectedDone = selected.items.filter((_, i) => checked[`${selected.id}-${i}`]).length;
  const firstName = (user?.name || 'Reviewer').split(' ')[0];
  const resetAuth = () => { setAuthError(''); setPassword(''); };
  const saveUserProfile = (profile) => {
    try { localStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile)); } catch (_error) {}
  };
  const handleLogin = () => {
    if (!email.trim() || !password.trim()) return setAuthError('Please enter your email and password.');
    let storedProfile = null;
    try {
      const raw = localStorage.getItem(USER_PROFILE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.email && parsed.email.toLowerCase() === email.trim().toLowerCase()) storedProfile = parsed;
    } catch (_error) {}
    const nextUser = { name: storedProfile?.name || name.trim() || 'Reviewer', email: email.trim() };
    setUser(nextUser);
    setName(nextUser.name);
    saveUserProfile(nextUser);
    setAuthError('');
    setScreen('home');
  };
  const handleSignUp = () => {
    if (!name.trim() || !email.trim() || !password.trim()) return setAuthError('Please fill in name, email, and password.');
    const nextUser = { name: name.trim(), email: email.trim() };
    setUser(nextUser);
    saveUserProfile(nextUser);
    setAuthError('');
    setScreen('home');
  };
  const handleLogout = () => {
    try {
      localStorage.removeItem(DISMISSED_NOTIFICATIONS_KEY);
      localStorage.removeItem(SAVED_CHECKLISTS_KEY);
      localStorage.removeItem(SUPPORT_REQUESTS_KEY);
    } catch (_error) {}
    setUser(null); setName(''); setEmail(''); setPassword(''); setChecked({}); setQuery(''); setSelectedId(DOCUMENTS[0].id); setRequiredDocs({}); setRequiredFilter('All'); setVerificationChecks({}); setUploadedFiles([]); setUploadError(''); resetAssessment(); setMissingFilter('All'); setPriorityFilter('All'); setSaveTab('save'); setSaveName(''); setSaveType('Both'); setSaveStatus(''); setExpandedSavedId(null); setNotificationFilter('All'); setDismissedNotifications([]); setSearchQuery(''); setSearchScope('All'); setCategoryQuery(''); setServiceQuery(''); setHelpQuery(''); setFaqCategory('All'); setExpandedFaqId(null); setShowSupportForm(false); setSupportSubject(''); setSupportMessage(''); setSupportStatus(''); setSupportRequests([]); setEditingProfile(false); setProfileName(''); setProfileEmail(''); setProfileStatus(''); setScreen('welcome');
  };
  const openDocument = (docId) => { setSelectedId(docId); setScreen('checklist'); };
  const openLanguage = () => { setLangGroup('All'); setLangQuery(''); setScreen('language'); };
  const chooseCategory = (cat) => { setCategoryId(cat.id); setRequiredDocId(cat.docIds[0]); };
  const toggleEligibility = (id) => { setEligibility((p) => ({ ...p, [id]: !p[id] })); };
  const eligibilityDone = ELIGIBILITY_ITEMS.filter((i) => eligibility[i.id]).length;
  const eligibilityReady = eligibilityDone === ELIGIBILITY_ITEMS.length;
  const handlePickDocuments = async () => {
    setUploadError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const assets = result.assets || [];
      const allowed = /\.(pdf|jpe?g|png)$/i;
      const picked = assets.filter((asset) => allowed.test(asset.name || ''));
      const skipped = assets.length - picked.length;
      if (skipped > 0) setUploadError(`${skipped} file${skipped > 1 ? 's' : ''} skipped. Only PDF, JPG, and PNG files are allowed.`);
      if (picked.length > 0) {
        setUploadedFiles((prev) => [
          ...prev,
          ...picked.map((asset) => ({
            id: `${Date.now()}-${Math.random()}-${asset.name}`,
            name: asset.name,
            size: asset.size,
            mimeType: asset.mimeType,
            uri: asset.uri,
          })),
        ]);
      }
    } catch (_error) {
      setUploadError('Could not select files. Please try again.');
    }
  };
  const removeUploadedFile = (id) => { setUploadedFiles((prev) => prev.filter((file) => file.id !== id)); };
  const assessmentItems = ASSESSMENT_SECTIONS.flatMap((section) => section.items.map((item) => ({ ...item, sectionTitle: section.title })));
  const assessmentTotal = assessmentItems.length;
  const assessmentConfirmed = assessmentItems.filter((item) => assessmentAnswers[item.id]).length;
  const assessmentRemaining = assessmentTotal - assessmentConfirmed;
  const assessmentPercent = assessmentTotal ? Math.round((assessmentConfirmed / assessmentTotal) * 100) : 0;
  const assessmentReady = assessmentRemaining === 0;
  const assessmentPendingItems = assessmentItems.filter((item) => !assessmentAnswers[item.id]);
  const toggleAssessmentItem = (id) => { setAssessmentAnswers((p) => ({ ...p, [id]: !p[id] })); };
  const resetAssessment = () => { setAssessmentAnswers({}); setAssessmentTab('requirements'); };
  const missingChecklistActions = DOCUMENTS.flatMap((doc) => doc.items
    .map((text, index) => ({
      key: `checklist-${doc.id}-${index}`,
      kind: 'checklist',
      group: 'Checklist',
      sourceTitle: doc.title,
      docId: doc.id,
      index,
      title: text,
      instruction: getMissingActionInstruction(text),
      screen: 'checklist',
    }))
    .filter((action) => !checked[`${doc.id}-${action.index}`]));
  const missingEligibilityActions = ELIGIBILITY_ITEMS.filter((item) => !eligibility[item.id]).map((item) => ({
    key: `eligibility-${item.id}`,
    kind: 'eligibility',
    group: 'Eligibility',
    sourceTitle: 'Basic requirements',
    id: item.id,
    title: item.title,
    instruction: `${item.desc} Confirm this before continuing.`,
    screen: 'eligibility',
  }));
  const missingRequiredDocActions = REQUIRED_DOCUMENTS.filter((doc) => requiredDocs[doc.id] !== 'completed').map((doc) => ({
    key: `required-${doc.id}`,
    kind: 'required',
    group: 'Documents',
    sourceTitle: 'Required documents',
    id: doc.id,
    title: doc.title,
    instruction: `${doc.desc} Collect it, then tap Completed in Required Documents.`,
    screen: 'requiredDocuments',
  }));
  const missingActions = [...missingChecklistActions, ...missingEligibilityActions, ...missingRequiredDocActions]
    .map((action) => ({ ...action, priority: getActionPriority(action) }))
    .sort((a, b) => PRIORITY_META[a.priority].order - PRIORITY_META[b.priority].order);
  const filteredMissingActions = missingFilter === 'All' ? missingActions : missingActions.filter((action) => action.group === missingFilter);
  const filteredPriorityActions = priorityFilter === 'All' ? missingActions : missingActions.filter((action) => action.priority === priorityFilter);
  const priorityCounts = {
    High: missingActions.filter((a) => a.priority === 'High').length,
    Medium: missingActions.filter((a) => a.priority === 'Medium').length,
    Low: missingActions.filter((a) => a.priority === 'Low').length,
  };
  const nextPriorityAction = missingActions[0];
  const resolveMissingAction = (action) => {
    if (action.kind === 'checklist') toggleItem(action.docId, action.index);
    if (action.kind === 'eligibility') toggleEligibility(action.id);
    if (action.kind === 'required') setRequiredDocStatus(action.id, 'completed');
  };
  const openMissingAction = (action) => { if (action.kind === 'checklist') setSelectedId(action.docId); setScreen(action.screen); };

  const pendingChecklistByDoc = DOCUMENTS.map((doc) => ({
    doc,
    count: doc.items.filter((_, i) => !checked[`${doc.id}-${i}`]).length,
  })).filter((item) => item.count > 0);
  const allReminders = [
    ...pendingChecklistByDoc.map(({ doc, count }) => ({
      key: `checklist-${doc.id}`,
      category: 'Checklist',
      icon: '☑',
      color: '#1D4ED8',
      tint: '#EAF2FF',
      title: `${doc.title}: ${count} task${count === 1 ? '' : 's'} pending`,
      message: `Reminder: ${count} of ${doc.items.length} checklist items for ${doc.title} are still unchecked. Open the checklist and confirm each item against the original document.`,
      screen: 'checklist',
      docId: doc.id,
      actionLabel: 'Open Checklist',
    })),
    ...(missingEligibilityActions.length > 0 ? [{
      key: 'eligibility',
      category: 'Requirements',
      icon: '!',
      color: '#C2650A',
      tint: '#FFF5EA',
      title: `Eligibility: ${missingEligibilityActions.length} requirement${missingEligibilityActions.length === 1 ? '' : 's'} unconfirmed`,
      message: `Reminder: Confirm ${missingEligibilityActions.length} basic eligibility requirement${missingEligibilityActions.length === 1 ? '' : 's'}, such as document readability and target language, before continuing.`,
      screen: 'eligibility',
      actionLabel: 'Check Eligibility',
    }] : []),
    ...(missingRequiredDocActions.length > 0 ? [{
      key: 'required',
      category: 'Requirements',
      icon: '▤',
      color: '#DC2626',
      tint: '#FEF2F2',
      title: `Required documents: ${missingRequiredDocActions.length} incomplete`,
      message: `Reminder: ${missingRequiredDocActions.length} required document${missingRequiredDocActions.length === 1 ? '' : 's'} are not marked as completed. Collect them and tap Completed in Required Documents.`,
      screen: 'requiredDocuments',
      actionLabel: 'View Documents',
    }] : []),
    ...(priorityCounts.High > 0 ? [{
      key: 'priority',
      category: 'Requirements',
      icon: '▲',
      color: '#DC2626',
      tint: '#FEE2E2',
      title: `${priorityCounts.High} high priority action${priorityCounts.High === 1 ? '' : 's'} need attention`,
      message: `Reminder: Finish the ${priorityCounts.High} high priority item${priorityCounts.High === 1 ? '' : 's'} first, including names, dates, numbers, and certification details.`,
      screen: 'priorityChecklist',
      actionLabel: 'See Priorities',
    }] : []),
  ];
  const activeNotifications = allReminders.filter((n) => {
    if (dismissedNotifications.includes(n.key)) return false;
    if (n.key === 'priority') return settings.priorityReminders;
    if (n.category === 'Checklist') return settings.checklistReminders;
    return settings.requirementReminders;
  });
  const filteredNotifications = notificationFilter === 'All' ? activeNotifications : activeNotifications.filter((n) => n.category === notificationFilter);
  const openNotification = (item) => { if (item.docId) setSelectedId(item.docId); setScreen(item.screen); };
  const dismissNotification = (key) => {
    const next = Array.from(new Set([...dismissedNotifications, key]));
    try { localStorage.setItem(DISMISSED_NOTIFICATIONS_KEY, JSON.stringify(next)); } catch (_error) {}
    setDismissedNotifications(next);
  };
  const clearDismissedNotifications = () => {
    try { localStorage.removeItem(DISMISSED_NOTIFICATIONS_KEY); } catch (_error) {}
    setDismissedNotifications([]);
  };
  const dismissAllNotifications = () => {
    const next = allReminders.map((n) => n.key);
    try { localStorage.setItem(DISMISSED_NOTIFICATIONS_KEY, JSON.stringify(next)); } catch (_error) {}
    setDismissedNotifications(next);
  };
  const storeSavedChecklists = (list) => {
    try {
      localStorage.setItem(SAVED_CHECKLISTS_KEY, JSON.stringify(list));
      return true;
    } catch (_error) {
      setSaveStatus('Could not save on this device. Please try again.');
      return false;
    }
  };
  const handleSaveChecklist = () => {
    const entry = {
      id: makeId(),
      title: saveName.trim() || `${saveType} Checklist`,
      type: saveType,
      savedAt: new Date().toLocaleString(),
      percent: progress,
      completed: completedProgressTasks.map(({ docId, docTitle, index, title }) => ({ docId, docTitle, index, title })),
      pending: remainingProgressTasks.map(({ docId, docTitle, index, title }) => ({ docId, docTitle, index, title })),
    };
    const next = [entry, ...savedChecklists];
    if (!storeSavedChecklists(next)) return;
    setSavedChecklists(next);
    setSaveName('');
    setExpandedSavedId(entry.id);
    setSaveStatus(`Saved "${entry.title}" with ${entry.completed.length} completed and ${entry.pending.length} pending tasks.`);
  };
  const deleteSavedChecklist = (id) => {
    const next = savedChecklists.filter((item) => item.id !== id);
    if (!storeSavedChecklists(next)) return;
    setSavedChecklists(next);
    if (expandedSavedId === id) setExpandedSavedId(null);
    setSaveStatus('Saved checklist deleted.');
  };
  const restoreSavedChecklist = (entry) => {
    const nextChecked = {};
    (entry.completed || []).forEach((task) => { nextChecked[`${task.docId}-${task.index}`] = true; });
    (entry.pending || []).forEach((task) => { nextChecked[`${task.docId}-${task.index}`] = false; });
    setChecked(nextChecked);
    setSaveStatus(`Restored "${entry.title}". Your checklist now matches this saved copy.`);
    setSaveTab('save');
  };

  const escHtml = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const buildChecklistHtml = (title, completed, pending) => {
    const date = new Date().toLocaleString();
    const row = (task, done) => `<tr><td class="status">${done ? '&#10003;' : '&#9675;'}</td><td>${escHtml(task.title)}</td><td class="doc">${escHtml(task.docTitle)}</td></tr>`;
    const section = (label, items, done, color) => `<h2 style="color:${color};margin:24px 0 8px;font-size:18px;">${label} (${items.length})</h2>${items.length ? `<table><thead><tr><th style="width:40px;">Status</th><th>Task</th><th>Document</th></tr></thead><tbody>${items.map((t) => row(t, done)).join('')}</tbody></table>` : `<p class="empty">No ${label.toLowerCase()}.</p>`}`;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
      body{font-family:Arial,Helvetica,sans-serif;padding:28px;color:#142033;line-height:1.4;}
      h1{margin:0 0 6px;font-size:26px;color:#102A56;} .meta{color:#5E6F8D;margin:0 0 4px;font-size:13px;}
      .summary{display:flex;gap:16px;margin:18px 0 8px;} .pill{background:#F4F8FF;border:1px solid #D6E6FF;border-radius:10px;padding:10px 14px;font-size:13px;}
      table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px;} th,td{border:1px solid #E3EAF5;padding:9px 10px;text-align:left;vertical-align:top;}
      th{background:#F7FAFD;color:#334A70;} .status{text-align:center;font-size:16px;width:40px;} .doc{color:#5E6F8D;width:28%;}
      .empty{color:#6B778C;font-size:13px;margin:6px 0 0;} .footer{margin-top:28px;font-size:11px;color:#7B8798;border-top:1px solid #E7EBF2;padding-top:10px;}
    </style></head><body>
      <h1>${escHtml(title)}</h1>
      <p class="meta">Generated: ${escHtml(date)}</p>
      <p class="meta">User: ${escHtml(user?.name || 'Reviewer')} (${escHtml(settings.showEmail ? (user?.email || 'no email') : 'email hidden')})</p>
      <p class="meta">Preferred language: ${escHtml(selectedLanguage.name)} (${selectedLanguage.native})</p>
      <div class="summary"><div class="pill"><strong>${completed.length}</strong> completed</div><div class="pill"><strong>${pending.length}</strong> pending</div><div class="pill"><strong>${completed.length + pending.length}</strong> total</div></div>
      ${section('Completed Tasks', completed, true, '#047857')}
      ${section('Pending Requirements', pending, false, '#C2650A')}
      <div class="footer">TransCheck &mdash; Public document translation checklist</div>
    </body></html>`;
  };

  const handleDownloadChecklist = async (entry) => {
    const title = entry?.title || saveName.trim() || 'Translation Checklist';
    const completed = entry ? (entry.completed || []) : completedProgressTasks.map(({ docId, docTitle, index, title: t }) => ({ docId, docTitle, index, title: t }));
    const pending = entry ? (entry.pending || []) : remainingProgressTasks.map(({ docId, docTitle, index, title: t }) => ({ docId, docTitle, index, title: t }));
    const filteredCompleted = entry ? (entry.type === 'Pending' ? [] : completed) : (saveType === 'Pending' ? [] : completed);
    const filteredPending = entry ? (entry.type === 'Completed' ? [] : pending) : (saveType === 'Completed' ? [] : pending);
    const html = buildChecklistHtml(title, filteredCompleted, filteredPending);
    if (Platform.OS === 'web') {
      try {
        const win = window.open('', '_blank');
        if (win) {
          win.document.open();
          win.document.write(html);
          win.document.close();
          win.onload = () => win.print();
          setSaveStatus('Print dialog opened. Choose Save as PDF to download your checklist.');
        } else {
          const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${title.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'transcheck-checklist'}.html`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setSaveStatus('Checklist downloaded. Open it in a browser and print to PDF.');
        }
      } catch (_error) {
        setSaveStatus('Could not prepare the checklist download. Please try again.');
      }
      return;
    }
    try {
      const { uri } = await Print.printToFileAsync({ html });
      await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf', dialogTitle: 'Download checklist PDF' });
    } catch (error) {
      Alert.alert('Download failed', error?.message || 'Could not create the PDF. Please try again.');
    }
  };
  const toggleVerification = (id) => { setVerificationChecks((p) => ({ ...p, [id]: !p[id] })); };
  const verificationDone = VERIFICATION_STEPS.filter((i) => verificationChecks[i.id]).length;
  const setRequiredDocStatus = (id, status) => { setRequiredDocs((p) => ({ ...p, [id]: p[id] === status ? undefined : status })); };
  const completedDocs = REQUIRED_DOCUMENTS.filter((d) => requiredDocs[d.id] === 'completed').length;
  const missingDocs = REQUIRED_DOCUMENTS.filter((d) => requiredDocs[d.id] === 'missing').length;
  const pendingDocs = REQUIRED_DOCUMENTS.length - completedDocs - missingDocs;
  const docsReady = missingDocs === 0 && pendingDocs === 0;
  const filteredRequiredDocs = REQUIRED_DOCUMENTS.filter((d) => {
    const status = requiredDocs[d.id] || 'pending';
    return requiredFilter === 'All' || status === requiredFilter.toLowerCase();
  });

  if (screen === 'welcome') {
    return (
      <SafeAreaView style={styles.welcomeSafe}>
        <StatusBar barStyle="dark-content" backgroundColor="#F4F8FF" />
        <View style={styles.welcomePage}>
          <View style={styles.welcomeTop}><View style={styles.welcomeBadge}><Text style={styles.welcomeBadgeText}>Trusted document review</Text></View></View>
          <View style={styles.welcomeHero}>
            <View style={styles.logoWrap}><View style={styles.logoOuter}><View style={styles.logoInner}><Text style={styles.logoText}>TC</Text></View></View></View>
            <Text style={styles.welcomeName}>TransCheck</Text>
            <Text style={styles.welcomeIntro}>Your simple checklist companion for accurate public document translations.</Text>
            <Text style={styles.welcomeSub}>Review passports, certificates, and official forms with confidence before submission.</Text>
            <View style={styles.featureList}>
              <Feature text="Clear checklists for common public documents" />
              <Feature text="Track progress and avoid missed details" />
              <Feature text="Professional, easy-to-use review flow" />
            </View>
          </View>
          <View style={styles.welcomeBottom}>
            <TouchableOpacity style={styles.getStartedBtn} activeOpacity={0.9} onPress={() => { resetAuth(); setScreen('login'); }}><Text style={styles.getStartedText}>Get Started</Text></TouchableOpacity>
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
          <TouchableOpacity style={styles.backLink} onPress={() => { resetAuth(); setScreen('welcome'); }}><Text style={styles.backLinkText}>← Back</Text></TouchableOpacity>
          <View style={styles.authHeader}>
            <View style={styles.authLogo}><Text style={styles.authLogoText}>TC</Text></View>
            <Text style={styles.authTitle}>{isLogin ? 'Welcome back' : 'Create account'}</Text>
            <Text style={styles.authSubtitle}>{isLogin ? 'Log in to continue your translation reviews.' : 'Sign up to start managing your translation checklists.'}</Text>
          </View>
          <View style={styles.authCard}>
            {!isLogin && <View style={styles.fieldGroup}><Text style={styles.label}>Full name</Text><TextInput value={name} onChangeText={setName} placeholder="Enter your name" placeholderTextColor="#8A94A6" style={styles.input} /></View>}
            <View style={styles.fieldGroup}><Text style={styles.label}>Email address</Text><TextInput value={email} onChangeText={setEmail} placeholder="Enter your email" placeholderTextColor="#8A94A6" style={styles.input} autoCapitalize="none" keyboardType="email-address" /></View>
            <View style={styles.fieldGroup}><Text style={styles.label}>Password</Text><TextInput value={password} onChangeText={setPassword} placeholder="Enter your password" placeholderTextColor="#8A94A6" style={styles.input} secureTextEntry /></View>
            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}
            <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={isLogin ? handleLogin : handleSignUp}><Text style={styles.primaryBtnText}>{isLogin ? 'Login' : 'Sign Up'}</Text></TouchableOpacity>
            <View style={styles.switchRow}><Text style={styles.switchText}>{isLogin ? "Don't have an account? " : 'Already have an account? '}</Text><TouchableOpacity onPress={() => { resetAuth(); setScreen(isLogin ? 'register' : 'login'); }}><Text style={styles.switchLink}>{isLogin ? 'Sign Up' : 'Login'}</Text></TouchableOpacity></View>
          </View>
          <Text style={styles.authFoot}>TransCheck keeps your review workflow simple and organized.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F6F8FB" />
      <View style={styles.appShell}>
        <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.brandRow}><View style={styles.logoMark}><Text style={styles.logoMarkText}>T</Text></View><View><Text style={styles.brand}>TransCheck</Text><Text style={styles.tagline}>Public document translation checklist</Text></View></View>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.headerSearchBtn} activeOpacity={0.8} onPress={() => setScreen('search')} accessibilityLabel="Search">
                <Text style={styles.headerSearchIcon}>⌕</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerSearchBtn} activeOpacity={0.8} onPress={() => setScreen('settings')} accessibilityLabel="Settings">
                <Text style={styles.headerSettingsIcon}>⚙</Text>
              </TouchableOpacity>
              {activeNotifications.length > 0 && (
                <TouchableOpacity style={styles.notifBell} activeOpacity={0.8} onPress={() => setScreen('notifications')} accessibilityLabel={`${activeNotifications.length} notifications`}>
                  <Text style={styles.notifBellIcon}>!</Text>
                  <View style={styles.notifBellCount}><Text style={styles.notifBellCountText}>{activeNotifications.length}</Text></View>
                </TouchableOpacity>
              )}
              <View style={styles.badge}><Text style={styles.badgeText}>Hi, {firstName}</Text></View>
            </View>
          </View>

          {screen === 'home' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Home Dashboard</Text>
                <Text style={styles.dashWelcome}>Welcome, {firstName} 👋</Text>
                <Text style={styles.dashSub}>Manage your translation reviews, track progress, and keep every public document accurate.</Text>
                <View style={styles.dashStatsRow}>
                  <View style={styles.dashStatCard}><Text style={styles.dashStatValue}>{progress}%</Text><Text style={styles.dashStatLabel}>Overall progress</Text></View>
                  <View style={styles.dashStatCard}><Text style={styles.dashStatValue}>{doneItems}/{totalItems}</Text><Text style={styles.dashStatLabel}>Items verified</Text></View>
                </View>
              </View>
              <View style={[styles.notifBanner, activeNotifications.length === 0 && styles.notifBannerClear]}>
                <View style={styles.notifBannerTop}>
                  <View style={[styles.notifBannerIcon, { backgroundColor: activeNotifications.length === 0 ? '#DCFCE7' : '#FFF3E4' }]}>
                    <Text style={[styles.notifBannerIconText, { color: activeNotifications.length === 0 ? '#047857' : '#C2650A' }]}>{activeNotifications.length === 0 ? '✓' : '!'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.notifBannerTitle}>{activeNotifications.length === 0 ? 'All caught up' : `${activeNotifications.length} reminder${activeNotifications.length === 1 ? '' : 's'} waiting`}</Text>
                    <Text style={styles.notifBannerMsg}>{activeNotifications.length === 0 ? 'No pending checklist activities or incomplete requirements.' : activeNotifications[0].message}</Text>
                  </View>
                </View>
                <View style={styles.notifBannerActions}>
                  <TouchableOpacity style={styles.notifBannerBtn} activeOpacity={0.8} onPress={() => setScreen('notifications')}><Text style={styles.notifBannerBtnText}>View Notifications</Text></TouchableOpacity>
                  {activeNotifications.length > 0 && <TouchableOpacity style={styles.notifBannerDismiss} activeOpacity={0.8} onPress={() => dismissNotification(activeNotifications[0].key)}><Text style={styles.notifBannerDismissText}>Dismiss</Text></TouchableOpacity>}
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Available services</Text><Text style={styles.sectionHint}>Choose what you need</Text></View>
              <ServiceCard icon="⚙" iconBg="#EEF2F7" iconColor="#334155" title="Settings" desc="Manage language, notifications, privacy, and your account." onPress={() => { setProfileStatus(''); setScreen('settings'); }} />
              <ServiceCard icon="?" iconBg="#ECFDF5" iconColor="#047857" title="Help & Support" desc={`Read frequently asked questions or contact support (${FAQ_ITEMS.length} FAQs).`} onPress={() => { setSupportStatus(''); setScreen('helpSupport'); }} />
              <ServiceCard icon="⌕" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Search" desc={`Find document categories and service information (${CATEGORIES.length + SERVICE_CATEGORIES.length} entries).`} onPress={() => setScreen('search')} />
              <ServiceCard icon="!" iconBg="#FFF5EA" iconColor="#C2650A" title="Notifications" desc={`Reminders for pending checklist tasks and incomplete requirements (${activeNotifications.length} active).`} onPress={() => setScreen('notifications')} />
              <ServiceCard icon="▤" iconBg="#F5F1FF" iconColor="#6D4CC2" title="Service Information" desc="Browse public document translation services and their procedures." onPress={() => setScreen('serviceInformation')} />
              <ServiceCard icon="☑" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Process Guide" desc="Follow a step-by-step guide to translate your public document." onPress={() => { setGuideStep(0); setScreen('processGuide'); }} />
              <ServiceCard icon="✓" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Translation Checklist" desc="Review step-by-step checks for each public document type." onPress={() => setScreen('checklist')} />
              <ServiceCard icon="☑" iconBg="#ECFDF5" iconColor="#047857" title="Checklist Assessment" desc={`Confirm requirements and view your assessment summary (${assessmentConfirmed}/${assessmentTotal} confirmed).`} onPress={() => setScreen('assessment')} />
              <ServiceCard icon="!" iconBg="#FFF5EA" iconColor="#C2650A" title="Missing Actions" desc={`See incomplete requirements and how to finish them (${missingActions.length} to complete).`} onPress={() => setScreen('missingActions')} />
              <ServiceCard icon="▲" iconBg="#FEF2F2" iconColor="#DC2626" title="Priority Checklist" desc={`Follow up in order — ${priorityCounts.High} high, ${priorityCounts.Medium} medium, ${priorityCounts.Low} low priority.`} onPress={() => setScreen('priorityChecklist')} />
              <ServiceCard icon="◕" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Progress Tracking" desc={`${progress}% complete · ${doneItems} done, ${remainingItems} remaining.`} onPress={() => setScreen('progressTracking')} />
              <ServiceCard icon="▣" iconBg="#F5F1FF" iconColor="#6D4CC2" title="Save Checklist" desc={`Save completed and pending lists or view saved copies (${savedChecklists.length} saved).`} onPress={() => { setSaveStatus(''); setScreen('saveChecklist'); }} />
              <ServiceCard icon="▤" iconBg="#EEF7F2" iconColor="#1D7A5A" title="Document Categories" desc="Choose birth, marriage, or educational certificates." onPress={() => setScreen('categories')} />
              <ServiceCard icon="▤" iconBg="#EEF7F2" iconColor="#1D7A5A" title="Documents" desc="Browse supported document types and open their checklists." onPress={() => setScreen('documents')} />
              <ServiceCard icon="?" iconBg="#ECFDF5" iconColor="#047857" title="Eligibility Check" desc="See if your document is ready for translation." onPress={() => setScreen('eligibility')} />
              <ServiceCard icon="☑" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Required Documents" desc={`Mark each document as completed or missing (${completedDocs}/${REQUIRED_DOCUMENTS.length} ready).`} onPress={() => setScreen('requiredDocuments')} />
              <ServiceCard icon="✦" iconBg="#FFF5EA" iconColor="#C2650A" title="Translation Requirements" desc="Learn about certified translations and how to verify your documents." onPress={() => setScreen('translationRequirements')} />
              <ServiceCard icon="↑" iconBg="#EAF2FF" iconColor="#1D4ED8" title="Document Upload" desc={`Select PDF, JPG, or PNG files (${uploadedFiles.length} selected).`} onPress={() => setScreen('upload')} />
              <ServiceCard icon="◎" iconBg="#FFF5EA" iconColor="#C2650A" title="Language Selection" desc={`Choose your preferred language (${selectedLanguage.name}).`} onPress={openLanguage} />
              <ServiceCard icon="●" iconBg="#F5F1FF" iconColor="#6D4CC2" title="Profile" desc="View your account details and manage your session." onPress={() => setScreen('profile')} />
              <View style={styles.quickCard}><View style={styles.quickHeader}><Text style={styles.quickTitle}>Quick tip</Text><View style={styles.quickPill}><Text style={styles.quickPillText}>Pro</Text></View></View><Text style={styles.quickText}>Start with the Checklist to verify names, dates, seals, and formatting before submitting a translated document.</Text></View>
            </>
          )}

          {screen === 'settings' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>App Settings</Text>
                <Text style={styles.dashTitle}>Preferences</Text>
                <Text style={styles.dashSub}>Customize language, notifications, privacy, and your account on this device.</Text>
              </View>

              <Text style={styles.sectionTitle}>Language</Text>
              <ServiceCard icon="文" iconBg="#EAF2FF" iconColor="#1D4ED8" title={`App language: ${selectedLanguage.name}`} desc={`${selectedLanguage.native} · Tap to choose a different language.`} onPress={openLanguage} />

              <Text style={styles.sectionTitle}>Notifications</Text>
              <View style={styles.checklistCard}>
                <SettingToggleRow title="Checklist reminders" desc="Show pending checklist banners and alerts." value={settings.checklistReminders} onToggle={() => updateSetting('checklistReminders', !settings.checklistReminders)} />
                <SettingToggleRow title="Requirement reminders" desc="Show document and missing requirement reminders." value={settings.requirementReminders} onToggle={() => updateSetting('requirementReminders', !settings.requirementReminders)} />
                <SettingToggleRow title="High priority alerts" desc="Highlight urgent actions that need attention." value={settings.priorityReminders} onToggle={() => updateSetting('priorityReminders', !settings.priorityReminders)} last />
              </View>
              <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.9} onPress={() => setScreen('notifications')}><Text style={styles.secondaryBtnText}>View Notifications ({activeNotifications.length})</Text></TouchableOpacity>

              <Text style={styles.sectionTitle}>Privacy</Text>
              <View style={styles.checklistCard}>
                <SettingToggleRow title="Show email in profile" desc="Display your email address on your profile and support requests." value={settings.showEmail} onToggle={() => updateSetting('showEmail', !settings.showEmail)} />
                <SettingToggleRow title="Show saved checklists" desc="Display saved checklist copies on your profile." value={settings.saveHistory} onToggle={() => updateSetting('saveHistory', !settings.saveHistory)} last />
              </View>
              <View style={styles.settingActionRow}>
                <TouchableOpacity style={styles.settingDangerBtn} activeOpacity={0.9} onPress={clearChecklistHistory}><Text style={styles.settingDangerBtnText}>Clear saved checklists</Text></TouchableOpacity>
                <TouchableOpacity style={styles.settingDangerBtn} activeOpacity={0.9} onPress={clearSupportHistory}><Text style={styles.settingDangerBtnText}>Clear support requests</Text></TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>Account</Text>
              <View style={styles.profileSection}>
                <Row label="Name" value={user?.name || 'Reviewer'} />
                <Row label="Email" value={settings.showEmail ? (user?.email || '-') : 'Hidden'} />
                <Row label="Preferred language" value={selectedLanguage.name} last />
              </View>
              <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.9} onPress={() => { startEditingProfile(); setScreen('profile'); }}><Text style={styles.secondaryBtnText}>Edit Profile Information</Text></TouchableOpacity>
              <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.9} onPress={() => confirmAction('Log out', 'Are you sure you want to log out?', handleLogout, 'Log Out')}><Text style={styles.logoutBtnText}>Log Out</Text></TouchableOpacity>
            </>
          )}

          {screen === 'helpSupport' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Help & Support</Text>
                <Text style={styles.dashWelcome}>We are here to help</Text>
                <Text style={styles.dashSub}>Find quick answers in the frequently asked questions or send a support request.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Help topics</Text>
                  <Text style={styles.langSelectedValue}>{FAQ_ITEMS.length} FAQs · {supportRequests.length} request{supportRequests.length === 1 ? '' : 's'} submitted</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Frequently asked questions</Text><Text style={styles.sectionHint}>{filteredFaqs.length} shown</Text></View>
              <TextInput value={helpQuery} onChangeText={setHelpQuery} placeholder="Search questions..." placeholderTextColor="#8A94A6" style={styles.search} />
              <View style={styles.langTabs}>
                {FAQ_CATEGORIES.map((cat) => (
                  <TouchableOpacity key={cat} style={[styles.langTab, faqCategory === cat && styles.langTabActive]} onPress={() => setFaqCategory(cat)}>
                    <Text style={[styles.langTabText, faqCategory === cat && styles.langTabTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {filteredFaqs.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>?</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching questions</Text>
                  <Text style={styles.uploadEmptyDesc}>Try another keyword or contact support below for help.</Text>
                </View>
              ) : filteredFaqs.map((faq) => {
                const open = expandedFaqId === faq.id;
                return (
                  <View key={faq.id} style={styles.faqCard}>
                    <TouchableOpacity style={styles.faqHeader} activeOpacity={0.8} onPress={() => setExpandedFaqId(open ? null : faq.id)}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.faqCategory}>{faq.category.toUpperCase()}</Text>
                        <Text style={styles.faqQuestion}>{faq.question}</Text>
                      </View>
                      <Text style={styles.faqToggle}>{open ? '−' : '+'}</Text>
                    </TouchableOpacity>
                    {open && <Text style={styles.faqAnswer}>{faq.answer}</Text>}
                  </View>
                );
              })}

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Contact support</Text><Text style={styles.sectionHint}>Send a request</Text></View>
              <View style={styles.checklistCard}>
                <Text style={styles.faqSupportIntro}>Need help with a document or a checklist? Send your question and include the document type and the step where you got stuck.</Text>
                <View style={styles.faqSupportInfo}>
                  <Row label="Name" value={user?.name || 'Reviewer'} />
                  <Row label="Email" value={settings.showEmail ? (user?.email || 'No email provided') : 'Hidden by privacy setting'} last />
                </View>
                {supportStatus ? <Text style={[styles.saveStatusText, supportStatus.startsWith('Could not') || supportStatus.startsWith('Please') ? styles.saveStatusTextErr : styles.saveStatusTextOk]}>{supportStatus}</Text> : null}
                {showSupportForm ? (
                  <>
                    <Text style={styles.label}>Subject</Text>
                    <TextInput value={supportSubject} onChangeText={setSupportSubject} placeholder="e.g. Question about birth certificate" placeholderTextColor="#8A94A6" style={styles.input} />
                    <Text style={styles.label}>Message</Text>
                    <TextInput value={supportMessage} onChangeText={setSupportMessage} placeholder="Describe your question or issue..." placeholderTextColor="#8A94A6" style={[styles.input, styles.faqMessageInput]} multiline numberOfLines={4} textAlignVertical="top" />
                    <View style={styles.faqSupportActions}>
                      <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={submitSupportRequest}><Text style={styles.primaryBtnText}>Submit Request</Text></TouchableOpacity>
                      <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.9} onPress={() => setShowSupportForm(false)}><Text style={styles.secondaryBtnText}>Cancel</Text></TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={() => { setSupportStatus(''); setShowSupportForm(true); }}><Text style={styles.primaryBtnText}>Contact Support</Text></TouchableOpacity>
                )}
              </View>

              {supportRequests.length > 0 && (
                <>
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Your support requests</Text><Text style={styles.sectionHint}>{supportRequests.length} submitted</Text></View>
                  {supportRequests.map((req) => (
                    <View key={req.id} style={styles.faqRequestCard}>
                      <View style={styles.docListTop}><Text style={styles.savedTitle}>{req.subject}</Text><Text style={styles.savedTypeText}>{req.id}</Text></View>
                      <Text style={styles.faqRequestMsg}>{req.message}</Text>
                      <Text style={styles.savedMeta}>{req.createdAt}</Text>
                    </View>
                  ))}
                </>
              )}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Before you write</Text>
                <Text style={styles.noteText}>Check the FAQs above first and include your document type and target language in your message so we can help faster. Support requests are saved on this device.</Text>
              </View>
            </>
          )}

          {screen === 'search' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Search</Text>
                <Text style={styles.dashWelcome}>Find what you need</Text>
                <Text style={styles.dashSub}>Search document categories, translation services, and their procedures.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Searchable entries</Text>
                  <Text style={styles.langSelectedValue}>{CATEGORIES.length} categories · {SERVICE_CATEGORIES.length} service groups</Text>
                </View>
              </View>

              <TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Search categories, services, or procedures..." placeholderTextColor="#8A94A6" style={styles.search} autoCorrect={false} />
              <View style={styles.langTabs}>
                {['All', 'Categories', 'Services'].map((scope) => {
                  const count = searchIndex.filter((item) => (scope === 'All' || item.scope === scope) && (!searchQuery.trim() || item.keywords.includes(searchQuery.trim().toLowerCase()))).length;
                  return (
                    <TouchableOpacity key={scope} style={[styles.langTab, searchScope === scope && styles.langTabActive]} onPress={() => setSearchScope(scope)}>
                      <Text style={[styles.langTabText, searchScope === scope && styles.langTabTextActive]}>{scope} ({count})</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{searchQuery.trim() ? 'Search results' : 'Browse all'}</Text>
                <Text style={styles.sectionHint}>{searchResults.length} found</Text>
              </View>
              {searchResults.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>⌕</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching results</Text>
                  <Text style={styles.uploadEmptyDesc}>No categories or services match &quot;{searchQuery.trim()}&quot;. Try a different word such as birth, passport, diploma, or certification.</Text>
                </View>
              ) : searchResults.map((item) => (
                <TouchableOpacity key={item.key} style={styles.searchResultCard} activeOpacity={0.9} onPress={() => openSearchResult(item)}>
                  <View style={[styles.searchResultIcon, { backgroundColor: item.tint }]}><Text style={[styles.searchResultIconText, { color: item.color }]}>{item.icon}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.searchResultTag, { color: item.color }]}>{item.scope.toUpperCase()}</Text>
                    <Text style={styles.searchResultTitle}>{item.title}</Text>
                    <Text style={styles.searchResultSub}>{item.subtitle}</Text>
                  </View>
                  <Text style={styles.serviceArrow}>›</Text>
                </TouchableOpacity>
              ))}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Tip</Text>
                <Text style={styles.noteText}>You can also search directly inside Document Categories and Service Information. Tap a result to open its section.</Text>
              </View>
            </>
          )}

          {screen === 'notifications' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Notifications</Text>
                <Text style={styles.dashWelcome}>Stay on track</Text>
                <Text style={styles.dashSub}>Clear reminders for pending checklist activities and incomplete requirements, updated as you complete each item.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Active reminders</Text>
                  <Text style={styles.langSelectedValue}>{activeNotifications.length} reminder{activeNotifications.length === 1 ? '' : 's'} · {missingActions.length} action{missingActions.length === 1 ? '' : 's'} to complete</Text>
                </View>
                <View style={styles.reqDocsCounts}>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{pendingChecklistByDoc.reduce((s, item) => s + item.count, 0)}</Text><Text style={styles.reqDocsCountLabel}>Pending tasks</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={[styles.reqDocsCountValue, { color: '#FDE68A' }]}>{missingEligibilityActions.length + missingRequiredDocActions.length}</Text><Text style={styles.reqDocsCountLabel}>Incomplete reqs</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{dismissedNotifications.filter((key) => allReminders.some((n) => n.key === key)).length}</Text><Text style={styles.reqDocsCountLabel}>Dismissed</Text></View>
                </View>
              </View>

              <View style={styles.langTabs}>
                {['All', 'Checklist', 'Requirements'].map((group) => {
                  const count = group === 'All' ? activeNotifications.length : activeNotifications.filter((n) => n.category === group).length;
                  return (
                    <TouchableOpacity key={group} style={[styles.langTab, notificationFilter === group && styles.langTabActive]} onPress={() => setNotificationFilter(group)}>
                      <Text style={[styles.langTabText, notificationFilter === group && styles.langTabTextActive]}>{group} ({count})</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {filteredNotifications.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>✓</Text></View>
                  <Text style={styles.uploadEmptyTitle}>{activeNotifications.length === 0 ? 'No pending reminders' : 'No reminders in this category'}</Text>
                  <Text style={styles.uploadEmptyDesc}>{activeNotifications.length === 0 ? 'All checklist tasks and requirements are complete. New reminders will appear here when something needs attention.' : 'Check another tab or clear dismissed reminders below.'}</Text>
                </View>
              ) : filteredNotifications.map((item) => (
                <View key={item.key} style={styles.notifCard}>
                  <View style={styles.notifCardTop}>
                    <View style={[styles.notifCardIcon, { backgroundColor: item.tint }]}><Text style={[styles.notifCardIconText, { color: item.color }]}>{item.icon}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notifCardTag, { color: item.color }]}>{item.category.toUpperCase()} REMINDER</Text>
                      <Text style={styles.notifCardTitle}>{item.title}</Text>
                    </View>
                  </View>
                  <Text style={styles.notifCardMsg}>{item.message}</Text>
                  <View style={styles.notifCardActions}>
                    <TouchableOpacity style={[styles.notifActionBtn, { borderColor: item.color }]} activeOpacity={0.8} onPress={() => openNotification(item)}><Text style={[styles.notifActionBtnText, { color: item.color }]}>{item.actionLabel} →</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.notifDismissBtn} activeOpacity={0.8} onPress={() => dismissNotification(item.key)}><Text style={styles.notifDismissBtnText}>Dismiss</Text></TouchableOpacity>
                  </View>
                </View>
              ))}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>About notifications</Text>
                <Text style={styles.noteText}>Reminders are generated from your current checklist, eligibility, and required document status. Dismissing a reminder hides it until you reset dismissed reminders, and completed items automatically clear their reminders.</Text>
              </View>
              {activeNotifications.length > 0 && <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.9} onPress={dismissAllNotifications}><Text style={styles.secondaryBtnText}>Dismiss All Reminders</Text></TouchableOpacity>}
              {dismissedNotifications.length > 0 && <TouchableOpacity style={[styles.primaryBtn, { marginTop: 12 }]} activeOpacity={0.9} onPress={clearDismissedNotifications}><Text style={styles.primaryBtnText}>Reset Dismissed Reminders ({dismissedNotifications.length})</Text></TouchableOpacity>}
            </>
          )}

          {screen === 'serviceInformation' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Service Information</Text>
                <Text style={styles.dashWelcome}>Translation services</Text>
                <Text style={styles.dashSub}>Explore the public document translation services we offer and follow the procedure for each category.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Preferred language</Text>
                  <Text style={styles.langSelectedValue}>{selectedLanguage.name} · {selectedLanguage.native}</Text>
                </View>
                <View style={styles.reqDocsCounts}>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{SERVICE_CATEGORIES.length}</Text><Text style={styles.reqDocsCountLabel}>Categories</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{SERVICE_CATEGORIES.reduce((s, c) => s + c.services.length, 0)}</Text><Text style={styles.reqDocsCountLabel}>Services</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{SERVICE_STEPS.length}</Text><Text style={styles.reqDocsCountLabel}>Steps</Text></View>
                </View>
              </View>

              <TextInput value={serviceQuery} onChangeText={setServiceQuery} placeholder="Search services or procedures..." placeholderTextColor="#8A94A6" style={styles.search} />
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Service categories</Text><Text style={styles.sectionHint}>{serviceResults.length} shown</Text></View>
              <View style={styles.langTabs}>
                {[{ id: 'All', title: 'All' }, ...SERVICE_CATEGORIES.map((c) => ({ id: c.id, title: c.title.split(' ')[0] }))].map((tab) => (
                  <TouchableOpacity key={tab.id} style={[styles.langTab, serviceId === tab.id && styles.langTabActive]} onPress={() => setServiceId(tab.id)}>
                    <Text style={[styles.langTabText, serviceId === tab.id && styles.langTabTextActive]}>{tab.title}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {serviceResults.filter((cat) => serviceId === 'All' || cat.id === serviceId).length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>⌕</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching services</Text>
                  <Text style={styles.uploadEmptyDesc}>Try a different keyword or reset the category tab to All.</Text>
                </View>
              ) : serviceResults.filter((cat) => serviceId === 'All' || cat.id === serviceId).map((cat) => (
                <View key={cat.id}>
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{cat.title}</Text><Text style={styles.sectionHint}>{cat.services.length} services</Text></View>
                  <View style={styles.checklistCard}>
                    <View style={styles.assessSectionHeader}>
                      <View style={[styles.assessSectionIcon, { backgroundColor: cat.tint }]}><Text style={[styles.assessSectionIconText, { color: cat.color }]}>{cat.icon}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.assessSectionTitle}>{cat.title}</Text>
                        <Text style={styles.assessSectionSub}>{cat.subtitle}</Text>
                      </View>
                    </View>
                    <View style={styles.divider} />
                    {cat.services.map((svc, index) => (
                      <View key={svc.title} style={[styles.itemRow, index === cat.services.length - 1 && { borderBottomWidth: 0 }]}>
                        <View style={[styles.reqRuleNum, { backgroundColor: cat.tint }]}><Text style={[styles.reqRuleNumText, { color: cat.color }]}>{index + 1}</Text></View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.eligItemTitle}>{svc.title}</Text>
                          <Text style={styles.eligItemDesc}>{svc.desc}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Procedure · {cat.title}</Text><Text style={styles.sectionHint}>{cat.procedure.length} steps</Text></View>
                  <View style={styles.checklistCard}>
                    {cat.procedure.map((step, index) => (
                      <View key={step} style={[styles.itemRow, index === cat.procedure.length - 1 && { borderBottomWidth: 0 }]}>
                        <View style={[styles.reqRuleNum, { backgroundColor: cat.tint }]}><Text style={[styles.reqRuleNumText, { color: cat.color }]}>{index + 1}</Text></View>
                        <Text style={styles.itemText}>{step}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>How a translation request works</Text><Text style={styles.sectionHint}>{SERVICE_STEPS.length} steps</Text></View>
              <View style={styles.checklistCard}>
                {SERVICE_STEPS.map((step, index) => (
                  <View key={step.title} style={[styles.itemRow, index === SERVICE_STEPS.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={styles.reqRuleNum}><Text style={styles.reqRuleNumText}>{index + 1}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eligItemTitle}>{step.title}</Text>
                      <Text style={styles.eligItemDesc}>{step.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Before you submit</Text>
                <Text style={styles.noteText}>Requirements can differ between offices and countries. Confirm the target language, certification, and any notarization or attestation rules with the receiving office before sending your documents.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('checklist')}><Text style={styles.primaryBtnText}>Open Translation Checklist</Text></TouchableOpacity>
            </>
          )}

          {screen === 'processGuide' && (() => {
            const activeStep = PROCESS_GUIDE[guideStep] || PROCESS_GUIDE[0];
            return (
              <>
                <View style={styles.dashboardHero}>
                  <Text style={styles.dashEyebrow}>Process Guide</Text>
                  <Text style={styles.dashWelcome}>Step by step</Text>
                  <Text style={styles.dashSub}>A simple guide to preparing, checking, certifying, and submitting your translated public document.</Text>
                  <View style={styles.langSelectedBar}>
                    <Text style={styles.langSelectedLabel}>Current step</Text>
                    <Text style={styles.langSelectedValue}>{guideStep + 1} of {PROCESS_GUIDE.length} · {activeStep.title}</Text>
                  </View>
                  <View style={[styles.reqDocsTrack, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <View style={[styles.reqDocsTrackFill, { width: `${Math.round(((guideStep + 1) / PROCESS_GUIDE.length) * 100)}%` }]} />
                  </View>
                </View>

                <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>The translation process</Text><Text style={styles.sectionHint}>Tap a step</Text></View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.guideRail}>
                  {PROCESS_GUIDE.map((step, index) => {
                    const active = index === guideStep;
                    return (
                      <TouchableOpacity key={step.id} activeOpacity={0.9} onPress={() => setGuideStep(index)} style={[styles.guideRailItem, active && { borderColor: step.color, backgroundColor: step.tint }]}>
                        <View style={[styles.guideRailIcon, { backgroundColor: active ? step.color : step.tint }]}>
                          <Text style={[styles.guideRailIconText, { color: active ? '#FFFFFF' : step.color }]}>{step.icon}</Text>
                        </View>
                        <Text style={[styles.guideRailNum, active && { color: step.color }]}>Step {index + 1}</Text>
                        <Text style={[styles.guideRailTitle, active && { color: step.color }]} numberOfLines={2}>{step.title}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.checklistCard}>
                  <View style={styles.assessSectionHeader}>
                    <View style={[styles.guideStepIcon, { backgroundColor: activeStep.tint }]}><Text style={[styles.guideStepIconText, { color: activeStep.color }]}>{activeStep.icon}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.guideStepLabel, { color: activeStep.color }]}>Step {guideStep + 1} of {PROCESS_GUIDE.length}</Text>
                      <Text style={styles.guideStepTitle}>{activeStep.title}</Text>
                      <Text style={styles.guideStepShort}>{activeStep.short}</Text>
                    </View>
                  </View>
                  <View style={styles.divider} />
                  {activeStep.steps.map((instruction, index) => (
                    <View key={instruction} style={[styles.itemRow, index === activeStep.steps.length - 1 && { borderBottomWidth: 0 }]}>
                      <View style={[styles.reqRuleNum, { backgroundColor: activeStep.tint }]}><Text style={[styles.reqRuleNumText, { color: activeStep.color }]}>{index + 1}</Text></View>
                      <Text style={styles.itemText}>{instruction}</Text>
                    </View>
                  ))}
                  <View style={styles.guideNavRow}>
                    <TouchableOpacity style={[styles.guideNavBtn, guideStep === 0 && styles.guideNavBtnDisabled]} activeOpacity={0.8} disabled={guideStep === 0} onPress={() => setGuideStep((s) => Math.max(0, s - 1))}>
                      <Text style={[styles.guideNavBtnText, guideStep === 0 && styles.guideNavBtnTextDisabled]}>← Previous</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.guideNavBtn, { backgroundColor: activeStep.color, borderColor: activeStep.color }]} activeOpacity={0.8} onPress={() => setGuideStep((s) => Math.min(PROCESS_GUIDE.length - 1, s + 1))}>
                      <Text style={[styles.guideNavBtnText, { color: '#FFFFFF' }]}>{guideStep === PROCESS_GUIDE.length - 1 ? 'Finished ✓' : 'Next →'}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>All steps at a glance</Text><Text style={styles.sectionHint}>{PROCESS_GUIDE.length} steps</Text></View>
                <View style={styles.checklistCard}>
                  {PROCESS_GUIDE.map((step, index) => (
                    <TouchableOpacity key={step.id} activeOpacity={0.8} onPress={() => setGuideStep(index)} style={[styles.guideOverviewRow, index === PROCESS_GUIDE.length - 1 && { borderBottomWidth: 0 }]}>
                      <View style={[styles.guideOverviewIcon, { backgroundColor: step.tint }]}><Text style={[styles.guideOverviewIconText, { color: step.color }]}>{step.icon}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.eligItemTitle}>{index + 1}. {step.title}</Text>
                        <Text style={styles.eligItemDesc}>{step.short}</Text>
                      </View>
                      <Text style={styles.serviceArrow}>›</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.noteBox}>
                  <Text style={styles.noteTitle}>Simple reminder</Text>
                  <Text style={styles.noteText}>Always confirm the rules of the receiving office for language, certification, and format before you submit your translation.</Text>
                </View>
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('checklist')}><Text style={styles.primaryBtnText}>Start the Checklist</Text></TouchableOpacity>
              </>
            );
          })()}

          {screen === 'checklist' && (
            <>
              <View style={styles.heroCard}>
                <View style={styles.heroTop}><View style={{ flex: 1 }}><Text style={styles.heroLabel}>Overall progress</Text><Text style={styles.heroTitle}>{progress}% complete</Text><Text style={styles.heroSub}>{doneItems} of {totalItems} checklist items verified across all documents.</Text></View><View style={styles.progressRing}><Text style={styles.progressRingText}>{progress}%</Text></View></View>
                <View style={styles.track}><View style={[styles.trackFill, { width: `${progress}%` }]} /></View>
                <View style={styles.heroStats}><Stat label="Documents" value={String(DOCUMENTS.length)} /><Stat label="Verified" value={String(doneItems)} /><Stat label="Remaining" value={String(totalItems - doneItems)} /></View>
              </View>
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Document types</Text><Text style={styles.sectionHint}>Select a document to review</Text></View>
              <TextInput value={query} onChangeText={setQuery} placeholder="Search document or checklist item..." placeholderTextColor="#8A94A6" style={styles.search} />
              {filteredDocs.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>⌕</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching documents</Text>
                  <Text style={styles.uploadEmptyDesc}>No documents or checklist items match &quot;{query.trim()}&quot;. Try another search term.</Text>
                </View>
              ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.docRow}>
                {filteredDocs.map((doc) => { const active = doc.id === selected.id; const docDone = doc.items.filter((_, i) => checked[`${doc.id}-${i}`]).length; return (
                  <TouchableOpacity key={doc.id} activeOpacity={0.85} onPress={() => setSelectedId(doc.id)} style={[styles.docCard, active && { borderColor: doc.color, backgroundColor: '#FFFFFF' }]}>
                    <View style={[styles.docIcon, { backgroundColor: doc.tint }]}><View style={[styles.docDot, { backgroundColor: doc.color }]} /></View>
                    <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text><Text style={styles.docMeta}>{docDone}/{doc.items.length} checked</Text>
                    {active && <View style={[styles.activeBar, { backgroundColor: doc.color }]} />}
                  </TouchableOpacity> ); })}
              </ScrollView>
              )}
              <View style={styles.infoCard}>
                <View style={styles.infoHeader}>
                  <View style={[styles.infoIcon, { backgroundColor: selected.tint }]}><Text style={styles.infoIconText}>i</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Document information</Text>
                    <Text style={styles.infoTitle}>{selected.title}</Text>
                  </View>
                </View>
                <Text style={styles.infoPurpose}>{(DOC_INFO[selected.id] || {}).purpose}</Text>
                <View style={styles.infoDivider} />
                <Text style={styles.infoReqTitle}>Basic translation requirements</Text>
                {((DOC_INFO[selected.id] || {}).requirements || []).map((req, i) => (
                  <View key={i} style={styles.reqRow}>
                    <View style={[styles.reqBullet, { backgroundColor: selected.color }]} />
                    <Text style={styles.reqText}>{req}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.checklistCard}>
                <View style={styles.checklistHeader}><View style={{ flex: 1 }}><Text style={styles.checklistLabel}>Checklist</Text><Text style={styles.checklistTitle}>{selected.title}</Text><Text style={styles.checklistSub}>{selected.subtitle}</Text></View><View style={[styles.countPill, { backgroundColor: selected.tint }]}><Text style={[styles.countPillText, { color: selected.color }]}>{selectedDone}/{selected.items.length}</Text></View></View>
                <View style={styles.divider} />
                {selected.items.map((item, index) => { const isDone = !!checked[`${selected.id}-${index}`]; return (
                  <TouchableOpacity key={`${selected.id}-${index}`} style={styles.itemRow} activeOpacity={0.8} onPress={() => toggleItem(selected.id, index)}>
                    <View style={[styles.checkbox, isDone && { backgroundColor: selected.color, borderColor: selected.color }]}>{isDone && <Text style={styles.checkmark}>✓</Text>}</View>
                    <View style={{ flex: 1 }}><Text style={[styles.itemText, isDone && styles.itemTextDone]}>{item}</Text></View>
                  </TouchableOpacity> ); })}
                <View style={styles.noteBox}><Text style={styles.noteTitle}>Reviewer note</Text><Text style={styles.noteText}>Confirm the translated document reflects the original meaning, format, and official details before submission.</Text></View>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('missingActions')}><Text style={styles.primaryBtnText}>View Missing Actions ({missingActions.length})</Text></TouchableOpacity>
            </>
          )}

          {screen === 'categories' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Document Categories</Text>
                <Text style={styles.dashWelcome}>Select your document</Text>
                <Text style={styles.dashSub}>Pick a category and the required document to open its translation checklist.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Selected document</Text>
                  <Text style={styles.langSelectedValue}>{requiredDoc.title}</Text>
                </View>
              </View>
              <TextInput value={categoryQuery} onChangeText={setCategoryQuery} placeholder="Search document categories..." placeholderTextColor="#8A94A6" style={styles.search} />
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text><Text style={styles.sectionHint}>{categoryResults.length} shown</Text></View>
              {categoryResults.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>⌕</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching categories</Text>
                  <Text style={styles.uploadEmptyDesc}>Try a different word such as birth, marriage, or education.</Text>
                </View>
              ) : categoryResults.map((cat) => { const active = cat.id === selectedCategory.id; return (
                <TouchableOpacity key={cat.id} style={[styles.categoryCard, active && { borderColor: cat.color, backgroundColor: '#FFFFFF' }]} activeOpacity={0.9} onPress={() => chooseCategory(cat)}>
                  <View style={[styles.categoryIcon, { backgroundColor: cat.tint }]}><Text style={[styles.categoryIconText, { color: cat.color }]}>{cat.icon}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.categoryTitle}>{cat.title}</Text>
                    <Text style={styles.categorySub}>{cat.subtitle}</Text>
                  </View>
                  <View style={[styles.categoryRadio, active && { borderColor: cat.color }]}>{active && <View style={[styles.categoryRadioDot, { backgroundColor: cat.color }]} />}</View>
                </TouchableOpacity>
              ); })}
              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Required document</Text><Text style={styles.sectionHint}>{selectedCategory.title}</Text></View>
              {categoryDocuments.map((doc) => { const active = doc.id === requiredDocId; return (
                <TouchableOpacity key={doc.id} style={[styles.docOptionCard, active && { borderColor: selectedCategory.color, backgroundColor: '#F8FBFF' }]} activeOpacity={0.9} onPress={() => setRequiredDocId(doc.id)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.categoryTitle}>{doc.title}</Text>
                    <Text style={styles.categorySub}>{doc.subtitle} · {doc.items.length} checklist items</Text>
                  </View>
                  <View style={[styles.categoryRadio, active && { borderColor: selectedCategory.color }]}>{active && <View style={[styles.categoryRadioDot, { backgroundColor: selectedCategory.color }]} />}</View>
                </TouchableOpacity>
              ); })}
              <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={() => openDocument(requiredDocId)}><Text style={styles.primaryBtnText}>Open Checklist</Text></TouchableOpacity>
            </>
          )}

          {screen === 'documents' && (
            <>
              <View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Documents</Text><Text style={styles.sectionHint}>Supported public document types</Text></View></View>
              {DOCUMENTS.map((doc) => { const docDone = doc.items.filter((_, i) => checked[`${doc.id}-${i}`]).length; const pct = Math.round((docDone / doc.items.length) * 100); return (
                <TouchableOpacity key={doc.id} style={styles.docListCard} activeOpacity={0.9} onPress={() => openDocument(doc.id)}>
                  <View style={[styles.docListIcon, { backgroundColor: doc.tint }]}><View style={[styles.docDot, { backgroundColor: doc.color, width: 14, height: 14, borderRadius: 7 }]} /></View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.docListTop}><Text style={styles.docListTitle}>{doc.title}</Text><Text style={[styles.docListPct, { color: doc.color }]}>{pct}%</Text></View>
                    <Text style={styles.docListSub}>{doc.subtitle}</Text>
                    <View style={styles.miniTrack}><View style={[styles.miniTrackFill, { width: `${pct}%`, backgroundColor: doc.color }]} /></View>
                    <Text style={styles.docListMeta}>{docDone} of {doc.items.length} items verified</Text>
                  </View>
                </TouchableOpacity> ); })}
            </>
          )}

          {screen === 'eligibility' && (
            <>
              <View style={styles.eligHero}>
                <Text style={styles.dashEyebrow}>Eligibility Check</Text>
                <Text style={styles.dashWelcome}>Are you ready?</Text>
                <Text style={styles.dashSub}>Check these basic requirements to see if your document is ready for translation service.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Status</Text>
                  <Text style={styles.langSelectedValue}>{eligibilityReady ? 'Eligible for translation service' : `${eligibilityDone} of ${ELIGIBILITY_ITEMS.length} requirements met`}</Text>
                </View>
              </View>

              <View style={styles.eligStatusCard}>
                <View style={[styles.eligStatusIcon, { backgroundColor: eligibilityReady ? '#DCFCE7' : '#FEF3C7' }]}>
                  <Text style={[styles.eligStatusIconText, { color: eligibilityReady ? '#047857' : '#B45309' }]}>{eligibilityReady ? '✓' : '!'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eligStatusTitle}>{eligibilityReady ? 'You are eligible' : 'Not ready yet'}</Text>
                  <Text style={styles.eligStatusDesc}>{eligibilityReady ? 'Your document meets the basic requirements. You can continue to choose a document and start the checklist.' : 'Complete the requirements below. This helps avoid delays in your translation.'}</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Basic eligibility requirements</Text><Text style={styles.sectionHint}>{eligibilityDone}/{ELIGIBILITY_ITEMS.length} met</Text></View>
              <View style={styles.checklistCard}>
                {ELIGIBILITY_ITEMS.map((item, index) => {
                  const isDone = !!eligibility[item.id];
                  return (
                    <TouchableOpacity key={item.id} style={[styles.itemRow, index === ELIGIBILITY_ITEMS.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.8} onPress={() => toggleEligibility(item.id)}>
                      <View style={[styles.checkbox, isDone && { backgroundColor: '#059669', borderColor: '#059669' }]}>{isDone && <Text style={styles.checkmark}>✓</Text>}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.eligItemTitle, isDone && styles.itemTextDone]}>{item.title}</Text>
                        <Text style={styles.eligItemDesc}>{item.desc}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Good to know</Text>
                <Text style={styles.noteText}>These are basic checks only. The final requirements may depend on the office or country where you submit the translation.</Text>
              </View>

              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('documents')}><Text style={styles.primaryBtnText}>Browse Documents</Text></TouchableOpacity>
            </>
          )}

          {screen === 'requiredDocuments' && (
            <>
              <View style={styles.reqDocsHero}>
                <Text style={styles.dashEyebrow}>Required Documents</Text>
                <Text style={styles.dashWelcome}>Document checklist</Text>
                <Text style={styles.dashSub}>Mark every required document as completed or missing before sending files for translation.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Status</Text>
                  <Text style={styles.langSelectedValue}>{docsReady ? 'All required documents completed' : `${completedDocs} of ${REQUIRED_DOCUMENTS.length} documents completed`}</Text>
                </View>
                <View style={[styles.reqDocsTrack, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <View style={[styles.reqDocsTrackFill, { width: `${Math.round((completedDocs / REQUIRED_DOCUMENTS.length) * 100)}%` }]} />
                </View>
                <View style={styles.reqDocsCounts}>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{completedDocs}</Text><Text style={styles.reqDocsCountLabel}>Completed</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={[styles.reqDocsCountValue, { color: '#FCA5A5' }]}>{missingDocs}</Text><Text style={styles.reqDocsCountLabel}>Missing</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{pendingDocs}</Text><Text style={styles.reqDocsCountLabel}>Pending</Text></View>
                </View>
              </View>

              <View style={styles.reqDocsStatusCard}>
                <View style={[styles.eligStatusIcon, { backgroundColor: docsReady ? '#DCFCE7' : missingDocs ? '#FEE2E2' : '#FEF3C7' }]}>
                  <Text style={[styles.eligStatusIconText, { color: docsReady ? '#047857' : missingDocs ? '#DC2626' : '#B45309' }]}>{docsReady ? '✓' : missingDocs ? '!' : '…'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eligStatusTitle}>{docsReady ? 'All documents ready' : missingDocs ? `${missingDocs} document${missingDocs > 1 ? 's' : ''} missing` : 'Review in progress'}</Text>
                  <Text style={styles.eligStatusDesc}>{docsReady ? 'You have marked all required documents as completed. You can proceed with the translation checklist.' : missingDocs ? 'Collect the missing documents listed below before submitting your translation request.' : 'Mark each item as Completed or Missing to track what still needs attention.'}</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Required document list</Text><Text style={styles.sectionHint}>{REQUIRED_DOCUMENTS.length} documents</Text></View>
              <View style={styles.langTabs}>
                {['All', 'Completed', 'Missing', 'Pending'].map((tab) => (
                  <TouchableOpacity key={tab} style={[styles.langTab, requiredFilter === tab && styles.langTabActive]} onPress={() => setRequiredFilter(tab)}>
                    <Text style={[styles.langTabText, requiredFilter === tab && styles.langTabTextActive]}>{tab}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.checklistCard}>
                {filteredRequiredDocs.length === 0 ? (
                  <Text style={styles.reqDocsEmpty}>No documents in this category.</Text>
                ) : filteredRequiredDocs.map((doc, index) => {
                  const status = requiredDocs[doc.id];
                  return (
                    <View key={doc.id} style={[styles.reqDocRow, index === filteredRequiredDocs.length - 1 && { borderBottomWidth: 0 }]}>
                      <View style={[styles.reqDocBadge, status === 'completed' && styles.reqDocBadgeDone, status === 'missing' && styles.reqDocBadgeMissing]}>
                        <Text style={[styles.reqDocBadgeText, status === 'completed' && styles.reqDocBadgeTextDone, status === 'missing' && styles.reqDocBadgeTextMissing]}>{status === 'completed' ? '✓' : status === 'missing' ? '!' : '○'}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reqDocTitle}>{doc.title}</Text>
                        <Text style={styles.reqDocDesc}>{doc.desc}</Text>
                        <View style={styles.reqDocActions}>
                          <TouchableOpacity activeOpacity={0.8} onPress={() => setRequiredDocStatus(doc.id, 'completed')} style={[styles.reqDocAction, status === 'completed' && styles.reqDocActionDone]}>
                            <Text style={[styles.reqDocActionText, status === 'completed' && styles.reqDocActionTextDone]}>✓ Completed</Text>
                          </TouchableOpacity>
                          <TouchableOpacity activeOpacity={0.8} onPress={() => setRequiredDocStatus(doc.id, 'missing')} style={[styles.reqDocAction, status === 'missing' && styles.reqDocActionMissing]}>
                            <Text style={[styles.reqDocActionText, status === 'missing' && styles.reqDocActionTextMissing]}>✕ Missing</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Good to know</Text>
                <Text style={styles.noteText}>Tap Completed or Missing for each document. Tap the same button again to clear its status. Requirements may vary by the office or country where you submit the translation.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('checklist')}><Text style={styles.primaryBtnText}>Open Translation Checklist</Text></TouchableOpacity>
            </>
          )}

          {screen === 'translationRequirements' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Translation Requirements</Text>
                <Text style={styles.dashWelcome}>What you need to know</Text>
                <Text style={styles.dashSub}>Simple rules for a correct translation, plus what a certified translation includes and how to check it.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Selected language</Text>
                  <Text style={styles.langSelectedValue}>{selectedLanguage.name} · {selectedLanguage.native}</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>What every translation must include</Text><Text style={styles.sectionHint}>{TRANSLATION_RULES.length} rules</Text></View>
              <View style={styles.checklistCard}>
                {TRANSLATION_RULES.map((rule, index) => (
                  <View key={rule.title} style={[styles.itemRow, index === TRANSLATION_RULES.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={styles.reqRuleNum}><Text style={styles.reqRuleNumText}>{index + 1}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eligItemTitle}>{rule.title}</Text>
                      <Text style={styles.eligItemDesc}>{rule.desc}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Certified translation</Text><Text style={styles.sectionHint}>For official use</Text></View>
              <View style={styles.certCard}>
                <View style={styles.certHeader}>
                  <View style={styles.certIcon}><Text style={styles.certIconText}>✓</Text></View>
                  <Text style={styles.certTitle}>What is it?</Text>
                </View>
                <Text style={styles.certBody}>{CERTIFIED_INFO.what}</Text>
                <View style={styles.infoDivider} />
                <Text style={styles.certTitle}>When do you need it?</Text>
                <Text style={styles.certBody}>{CERTIFIED_INFO.when}</Text>
                <View style={styles.infoDivider} />
                <Text style={styles.infoReqTitle}>What the certificate must include</Text>
                {CERTIFIED_INFO.includes.map((line, i) => (
                  <View key={i} style={styles.reqRow}>
                    <View style={[styles.reqBullet, { backgroundColor: '#C2650A' }]} />
                    <Text style={styles.reqText}>{line}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>How to verify your translation</Text><Text style={styles.sectionHint}>{verificationDone}/{VERIFICATION_STEPS.length} checked</Text></View>
              <View style={styles.checklistCard}>
                {VERIFICATION_STEPS.map((step, index) => {
                  const isDone = !!verificationChecks[step.id];
                  return (
                    <TouchableOpacity key={step.id} style={[styles.itemRow, index === VERIFICATION_STEPS.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.8} onPress={() => toggleVerification(step.id)}>
                      <View style={[styles.checkbox, isDone && styles.verifCheckboxDone]}>{isDone && <Text style={styles.checkmark}>✓</Text>}</View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.eligItemTitle, isDone && styles.itemTextDone]}>{step.title}</Text>
                        <Text style={styles.eligItemDesc}>{step.desc}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Simple reminder</Text>
                <Text style={styles.noteText}>Rules can differ between offices and countries. Check with the place that will receive your translation to confirm what they accept.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('requiredDocuments')}><Text style={styles.primaryBtnText}>View Required Documents</Text></TouchableOpacity>
            </>
          )}

          {screen === 'upload' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Document Upload</Text>
                <Text style={styles.dashWelcome}>Select your files</Text>
                <Text style={styles.dashSub}>Choose clear copies of your documents in PDF, JPG, or PNG format.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Selected files</Text>
                  <Text style={styles.langSelectedValue}>{uploadedFiles.length} file{uploadedFiles.length === 1 ? '' : 's'} ready</Text>
                </View>
              </View>

              <View style={styles.uploadPickCard}>
                <View style={styles.uploadFormats}>
                  <View style={styles.uploadFormatPill}><Text style={styles.uploadFormatText}>PDF</Text></View>
                  <View style={styles.uploadFormatPill}><Text style={styles.uploadFormatText}>JPG</Text></View>
                  <View style={styles.uploadFormatPill}><Text style={styles.uploadFormatText}>PNG</Text></View>
                </View>
                <TouchableOpacity style={styles.uploadBtn} activeOpacity={0.9} onPress={handlePickDocuments}>
                  <Text style={styles.uploadBtnIcon}>↑</Text>
                  <Text style={styles.uploadBtnText}>Choose Files</Text>
                  <Text style={styles.uploadBtnSub}>PDF, JPG, or PNG from your device</Text>
                </TouchableOpacity>
                {uploadError ? <Text style={styles.uploadErrorText}>{uploadError}</Text> : null}
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Uploaded files</Text><Text style={styles.sectionHint}>{uploadedFiles.length} selected</Text></View>
              {uploadedFiles.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>▤</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No files selected yet</Text>
                  <Text style={styles.uploadEmptyDesc}>Tap Choose Files to add PDF, JPG, or PNG documents for translation.</Text>
                </View>
              ) : (
                <View style={styles.checklistCard}>
                  {uploadedFiles.map((file, index) => {
                    const ext = (file.name || '').split('.').pop().toUpperCase();
                    const sizeText = file.size != null
                      ? (file.size < 1024 ? `${file.size} B` : file.size < 1024 * 1024 ? `${(file.size / 1024).toFixed(1)} KB` : `${(file.size / (1024 * 1024)).toFixed(1)} MB`)
                      : 'Size unknown';
                    return (
                      <View key={file.id} style={[styles.uploadFileRow, index === uploadedFiles.length - 1 && { borderBottomWidth: 0 }]}>
                        <View style={styles.uploadFileIcon}><Text style={styles.uploadFileIconText}>{ext === 'PDF' ? 'PDF' : 'IMG'}</Text></View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.uploadFileName} numberOfLines={2}>{file.name}</Text>
                          <Text style={styles.uploadFileMeta}>{ext} · {sizeText}</Text>
                        </View>
                        <TouchableOpacity style={styles.uploadRemoveBtn} activeOpacity={0.8} onPress={() => removeUploadedFile(file.id)} accessibilityLabel={`Remove ${file.name}`}>
                          <Text style={styles.uploadRemoveText}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Helpful tip</Text>
                <Text style={styles.noteText}>Make sure each scan is clear and includes all pages. Tap ✕ beside a file to remove it from the list.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('requiredDocuments')}><Text style={styles.primaryBtnText}>Check Required Documents</Text></TouchableOpacity>
            </>
          )}

          {screen === 'saveChecklist' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Save Checklist</Text>
                <Text style={styles.dashWelcome}>Keep your lists</Text>
                <Text style={styles.dashSub}>Save a copy of your completed and pending checklist tasks on this device, then view or restore them anytime.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Current checklist</Text>
                  <Text style={styles.langSelectedValue}>{progress}% complete · {doneItems} done, {remainingItems} pending</Text>
                </View>
                <View style={styles.reqDocsCounts}>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{doneItems}</Text><Text style={styles.reqDocsCountLabel}>Completed</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={[styles.reqDocsCountValue, { color: '#FDE68A' }]}>{remainingItems}</Text><Text style={styles.reqDocsCountLabel}>Pending</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{savedChecklists.length}</Text><Text style={styles.reqDocsCountLabel}>Saved</Text></View>
                </View>
              </View>

              <View style={styles.langTabs}>
                <TouchableOpacity style={[styles.langTab, saveTab === 'save' && styles.langTabActive]} onPress={() => setSaveTab('save')}>
                  <Text style={[styles.langTabText, saveTab === 'save' && styles.langTabTextActive]}>Save Checklist</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.langTab, saveTab === 'saved' && styles.langTabActive]} onPress={() => { setSaveStatus(''); setSaveTab('saved'); }}>
                  <Text style={[styles.langTabText, saveTab === 'saved' && styles.langTabTextActive]}>View Saved ({savedChecklists.length})</Text>
                </TouchableOpacity>
              </View>

              {saveStatus ? <Text style={[styles.saveStatusText, saveStatus.startsWith('Could not') ? styles.saveStatusTextErr : styles.saveStatusTextOk]}>{saveStatus}</Text> : null}

              {saveTab === 'save' ? (
                <>
                  <View style={styles.checklistCard}>
                    <Text style={styles.label}>Checklist name (optional)</Text>
                    <TextInput value={saveName} onChangeText={setSaveName} placeholder="e.g. Birth certificate — visa application" placeholderTextColor="#8A94A6" style={styles.input} />
                    <View style={styles.divider} />
                    <Text style={styles.infoReqTitle}>What to save</Text>
                    <View style={styles.missTabs}>
                      {['Both', 'Completed', 'Pending'].map((type) => (
                        <TouchableOpacity key={type} style={[styles.missTab, saveType === type && styles.langTabActive]} onPress={() => setSaveType(type)}>
                          <Text style={[styles.missTabText, saveType === type && styles.langTabTextActive]}>{type}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View style={styles.noteBox}>
                      <Text style={styles.noteTitle}>Included in this save</Text>
                      <Text style={styles.noteText}>{saveType === 'Both' ? `${doneItems} completed and ${remainingItems} pending tasks across ${DOCUMENTS.length} document types.` : saveType === 'Completed' ? `${doneItems} completed tasks across ${DOCUMENTS.length} document types.` : `${remainingItems} pending tasks across ${DOCUMENTS.length} document types.`} The full snapshot is kept so you can restore it later.</Text>
                    </View>
                  </View>
                  <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={handleSaveChecklist}><Text style={styles.primaryBtnText}>Save {saveType} Checklist</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.9} onPress={() => handleDownloadChecklist(null)}><Text style={styles.secondaryBtnText}>Download Checklist PDF</Text></TouchableOpacity>
                </>
              ) : savedChecklists.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>▣</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No saved checklists yet</Text>
                  <Text style={styles.uploadEmptyDesc}>Save your current completed and pending checklist tasks to see them here.</Text>
                </View>
              ) : savedChecklists.map((entry) => {
                const expanded = expandedSavedId === entry.id;
                const shownCompleted = entry.type !== 'Pending' ? (entry.completed || []) : [];
                const shownPending = entry.type !== 'Completed' ? (entry.pending || []) : [];
                return (
                  <View key={entry.id} style={styles.missCard}>
                    <View style={styles.savedTop}>
                      <View style={styles.savedTypeBadge}><Text style={styles.savedTypeText}>{(entry.type || 'Both').toUpperCase()}</Text></View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.savedTitle}>{entry.title}</Text>
                        <Text style={styles.savedMeta}>{entry.savedAt} · {entry.percent ?? 0}% complete</Text>
                      </View>
                    </View>
                    <Text style={styles.savedCounts}>{(entry.completed || []).length} completed · {(entry.pending || []).length} pending</Text>
                    <View style={styles.savedActions}>
                      <TouchableOpacity style={styles.savedActionBtn} activeOpacity={0.8} onPress={() => setExpandedSavedId(expanded ? null : entry.id)}><Text style={styles.savedActionBtnText}>{expanded ? 'Hide Tasks' : 'View Tasks'}</Text></TouchableOpacity>
                      <TouchableOpacity style={styles.savedActionBtn} activeOpacity={0.8} onPress={() => handleDownloadChecklist(entry)}><Text style={styles.savedActionBtnText}>Download PDF</Text></TouchableOpacity>
                      <TouchableOpacity style={styles.savedActionBtn} activeOpacity={0.8} onPress={() => restoreSavedChecklist(entry)}><Text style={styles.savedActionBtnText}>Restore</Text></TouchableOpacity>
                      <TouchableOpacity style={styles.savedActionDanger} activeOpacity={0.8} onPress={() => deleteSavedChecklist(entry.id)}><Text style={styles.savedActionDangerText}>Delete</Text></TouchableOpacity>
                    </View>
                    {expanded && (
                      <View style={styles.savedTaskList}>
                        {shownCompleted.length > 0 && (
                          <View>
                            <Text style={[styles.savedSectionLabel, { color: '#047857' }]}>Completed ({shownCompleted.length})</Text>
                            {shownCompleted.map((task, i) => (
                              <View key={`c-${i}`} style={styles.savedTaskRow}>
                                <View style={styles.savedTaskBadgeDone}><Text style={styles.savedTaskBadgeTextDone}>✓</Text></View>
                                <View style={{ flex: 1 }}><Text style={styles.savedTaskText}>{task.title}</Text><Text style={styles.savedTaskMeta}>{task.docTitle}</Text></View>
                              </View>
                            ))}
                          </View>
                        )}
                        {shownPending.length > 0 && (
                          <View>
                            <Text style={[styles.savedSectionLabel, { color: '#C2650A' }]}>Pending ({shownPending.length})</Text>
                            {shownPending.map((task, i) => (
                              <View key={`p-${i}`} style={styles.savedTaskRow}>
                                <View style={styles.savedTaskBadgePending}><Text style={styles.savedTaskBadgeTextPending}>○</Text></View>
                                <View style={{ flex: 1 }}><Text style={styles.savedTaskText}>{task.title}</Text><Text style={styles.savedTaskMeta}>{task.docTitle}</Text></View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>About saved checklists</Text>
                <Text style={styles.noteText}>Saved checklists are stored on this device. Download a PDF to share or keep a copy. View a saved copy to read its completed and pending tasks, Restore to apply it to your current checklist, or Delete to remove it.</Text>
              </View>
            </>
          )}

          {screen === 'progressTracking' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Progress Tracking</Text>
                <Text style={styles.dashWelcome}>{progress}% complete</Text>
                <Text style={styles.dashSub}>{doneItems} of {totalItems} checklist tasks completed across {DOCUMENTS.length} document types.</Text>
                <View style={[styles.reqDocsTrack, { backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 0, marginBottom: 16 }]}>
                  <View style={[styles.reqDocsTrackFill, { width: `${progress}%` }]} />
                </View>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Current status</Text>
                  <Text style={styles.langSelectedValue}>{remainingItems === 0 ? 'All checklist tasks completed' : `${remainingItems} task${remainingItems === 1 ? '' : 's'} remaining`}</Text>
                </View>
                <View style={styles.reqDocsCounts}>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{doneItems}</Text><Text style={styles.reqDocsCountLabel}>Completed</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={[styles.reqDocsCountValue, { color: '#FDE68A' }]}>{remainingItems}</Text><Text style={styles.reqDocsCountLabel}>Remaining</Text></View>
                  <View style={styles.reqDocsCountBox}><Text style={styles.reqDocsCountValue}>{progress}%</Text><Text style={styles.reqDocsCountLabel}>Progress</Text></View>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>By document</Text><Text style={styles.sectionHint}>Tap to open checklist</Text></View>
              {DOCUMENTS.map((doc) => {
                const docDone = doc.items.filter((_, i) => checked[`${doc.id}-${i}`]).length;
                const pct = Math.round((docDone / doc.items.length) * 100);
                return (
                  <TouchableOpacity key={doc.id} style={styles.docListCard} activeOpacity={0.9} onPress={() => openDocument(doc.id)}>
                    <View style={[styles.docListIcon, { backgroundColor: doc.tint }]}><View style={[styles.docDot, { backgroundColor: doc.color, width: 14, height: 14, borderRadius: 7 }]} /></View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.docListTop}><Text style={styles.docListTitle}>{doc.title}</Text><Text style={[styles.docListPct, { color: doc.color }]}>{pct}%</Text></View>
                      <View style={styles.miniTrack}><View style={[styles.miniTrackFill, { width: `${pct}%`, backgroundColor: doc.color }]} /></View>
                      <Text style={styles.docListMeta}>{docDone} of {doc.items.length} completed · {doc.items.length - docDone} remaining</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Completed tasks</Text><Text style={styles.sectionHint}>{completedProgressTasks.length} done</Text></View>
              <View style={styles.checklistCard}>
                {completedProgressTasks.length === 0 ? (
                  <Text style={styles.reqDocsEmpty}>No tasks completed yet. Tap a remaining task to mark it done.</Text>
                ) : completedProgressTasks.map((task, index) => (
                  <View key={task.key} style={[styles.progTaskRow, index === completedProgressTasks.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={styles.progTaskBadgeDone}><Text style={styles.progTaskBadgeTextDone}>✓</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.progTaskTitle}>{task.title}</Text>
                      <Text style={styles.progTaskMeta}>{task.docTitle}</Text>
                    </View>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => toggleItem(task.docId, task.index)} style={styles.progTaskBtn}><Text style={styles.progTaskBtnText}>Undo</Text></TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Remaining tasks</Text><Text style={styles.sectionHint}>{remainingProgressTasks.length} to do</Text></View>
              <View style={styles.checklistCard}>
                {remainingProgressTasks.length === 0 ? (
                  <Text style={styles.reqDocsEmpty}>All checklist tasks are complete. Great work!</Text>
                ) : remainingProgressTasks.map((task, index) => (
                  <View key={task.key} style={[styles.progTaskRow, index === remainingProgressTasks.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={styles.progTaskBadgeRemaining}><Text style={styles.progTaskBadgeTextRemaining}>○</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.progTaskTitle}>{task.title}</Text>
                      <Text style={styles.progTaskMeta}>{task.docTitle}</Text>
                    </View>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => toggleItem(task.docId, task.index)} style={styles.progTaskBtnDone}><Text style={styles.progTaskBtnTextDone}>✓ Done</Text></TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>Keep your progress current</Text>
                <Text style={styles.noteText}>Mark each task done as you verify it. Tap Undo on a completed task if you need to review it again. Progress is also shown on the main Checklist screen.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('checklist')}><Text style={styles.primaryBtnText}>Open Translation Checklist</Text></TouchableOpacity>
            </>
          )}

          {screen === 'priorityChecklist' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Priority Checklist</Text>
                <Text style={styles.dashWelcome}>What to do first</Text>
                <Text style={styles.dashSub}>Pending actions are ranked high, medium, and low so you can complete the most important requirements first.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Next up</Text>
                  <Text style={styles.langSelectedValue} numberOfLines={2}>{nextPriorityAction ? `${PRIORITY_META[nextPriorityAction.priority].label}: ${nextPriorityAction.title}` : 'Nothing pending — all caught up'}</Text>
                </View>
                <View style={styles.reqDocsCounts}>
                  {['High', 'Medium', 'Low'].map((level) => (
                    <TouchableOpacity key={level} activeOpacity={0.8} onPress={() => setPriorityFilter(level)} style={styles.reqDocsCountBox}>
                      <Text style={[styles.reqDocsCountValue, { color: level === 'High' ? '#FCA5A5' : level === 'Medium' ? '#FDE68A' : '#FFFFFF' }]}>{priorityCounts[level]}</Text>
                      <Text style={styles.reqDocsCountLabel}>{level}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={[styles.eligStatusCard, nextPriorityAction && priorityCounts.High > 0 ? { borderColor: '#FECACA', backgroundColor: '#FEF2F2' } : missingActions.length === 0 && { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' }]}>
                <View style={[styles.eligStatusIcon, { backgroundColor: missingActions.length === 0 ? '#DCFCE7' : priorityCounts.High > 0 ? '#FEE2E2' : '#FFF3E4' }]}>
                  <Text style={[styles.eligStatusIconText, { color: missingActions.length === 0 ? '#047857' : priorityCounts.High > 0 ? '#DC2626' : '#C2650A' }]}>{missingActions.length === 0 ? '✓' : '▲'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eligStatusTitle}>{missingActions.length === 0 ? 'All caught up' : priorityCounts.High > 0 ? 'Start with high priority' : 'No high-priority actions left'}</Text>
                  <Text style={styles.eligStatusDesc}>{missingActions.length === 0 ? 'Every requirement is complete. You can review your assessment summary.' : priorityCounts.High > 0 ? `Complete ${priorityCounts.High} high-priority action${priorityCounts.High === 1 ? '' : 's'} first, then move to medium and low.` : 'Only medium and low follow-up items remain.'}</Text>
                  {nextPriorityAction && <TouchableOpacity activeOpacity={0.8} onPress={() => openMissingAction(nextPriorityAction)} style={styles.prioStartBtn}><Text style={styles.prioStartBtnText}>Open First Action ›</Text></TouchableOpacity>}
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Follow-up order</Text><Text style={styles.sectionHint}>{missingActions.length} pending</Text></View>
              <View style={styles.missTabs}>
                {['All', 'High', 'Medium', 'Low'].map((level) => (
                  <TouchableOpacity key={level} style={[styles.missTab, priorityFilter === level && (level === 'High' ? styles.prioTabHigh : level === 'Medium' ? styles.prioTabMedium : level === 'Low' ? styles.prioTabLow : styles.missTabActive)]} onPress={() => setPriorityFilter(level)}>
                    <Text style={[styles.missTabText, priorityFilter === level && (level === 'High' ? styles.prioTabTextHigh : level === 'Medium' ? styles.prioTabTextMedium : level === 'Low' ? styles.prioTabTextLow : styles.missTabTextActive)]}>{level} ({level === 'All' ? missingActions.length : priorityCounts[level]})</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {filteredPriorityActions.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>✓</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No actions in this priority</Text>
                  <Text style={styles.uploadEmptyDesc}>{missingActions.length === 0 ? 'All checklist, eligibility, and document requirements are complete.' : 'Choose another priority or view all pending actions.'}</Text>
                </View>
              ) : ['High', 'Medium', 'Low'].filter((level) => priorityFilter === 'All' || priorityFilter === level).map((level) => {
                const groupActions = filteredPriorityActions.filter((action) => action.priority === level);
                if (groupActions.length === 0) return null;
                const meta = PRIORITY_META[level];
                return (
                  <View key={level}>
                    <View style={styles.sectionHeader}>
                      <View style={styles.prioGroupTitle}><View style={[styles.prioGroupDot, { backgroundColor: meta.color }]} /><Text style={styles.sectionTitle}>{meta.label}</Text></View>
                      <Text style={styles.sectionHint}>{meta.hint} · {groupActions.length}</Text>
                    </View>
                    {groupActions.map((action) => (
                      <PriorityActionCard key={action.key} action={action} onDone={() => resolveMissingAction(action)} onOpen={() => openMissingAction(action)} />
                    ))}
                  </View>
                );
              })}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>How priorities are set</Text>
                <Text style={styles.noteText}>High covers identity details, dates, numbers, certification, and core required documents. Medium covers completeness, layout, stamps, and supporting documents. Low covers final review items and record keeping.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('missingActions')}><Text style={styles.primaryBtnText}>See All Missing Actions</Text></TouchableOpacity>
            </>
          )}

          {screen === 'missingActions' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Missing Actions</Text>
                <Text style={styles.dashWelcome}>Still to complete</Text>
                <Text style={styles.dashSub}>We check your checklist, eligibility, and required documents to list every unfinished requirement with a simple instruction.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Action status</Text>
                  <Text style={styles.langSelectedValue}>{missingActions.length === 0 ? 'All requirements complete' : `${missingActions.length} action${missingActions.length === 1 ? '' : 's'} to complete`}</Text>
                </View>
              </View>

              <View style={[styles.eligStatusCard, missingActions.length === 0 && { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' }]}>
                <View style={[styles.eligStatusIcon, { backgroundColor: missingActions.length === 0 ? '#DCFCE7' : '#FFF3E4' }]}>
                  <Text style={[styles.eligStatusIconText, { color: missingActions.length === 0 ? '#047857' : '#C2650A' }]}>{missingActions.length === 0 ? '✓' : '!'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eligStatusTitle}>{missingActions.length === 0 ? 'Nothing missing' : `${missingActions.length} missing action${missingActions.length === 1 ? '' : 's'} found`}</Text>
                  <Text style={styles.eligStatusDesc}>{missingActions.length === 0 ? 'Every requirement is confirmed. You are ready for the final assessment.' : 'Follow each simple instruction below, then tap Mark Done to clear it from the list.'}</Text>
                </View>
              </View>

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Missing actions</Text><Text style={styles.sectionHint}>{filteredMissingActions.length} shown</Text></View>
              <View style={styles.missTabs}>
                {['All', 'Checklist', 'Eligibility', 'Documents'].map((group) => {
                  const count = group === 'All' ? missingActions.length : missingActions.filter((a) => a.group === group).length;
                  return (
                    <TouchableOpacity key={group} style={[styles.missTab, missingFilter === group && styles.missTabActive]} onPress={() => setMissingFilter(group)}>
                      <Text style={[styles.missTabText, missingFilter === group && styles.missTabTextActive]}>{group} ({count})</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {filteredMissingActions.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>✓</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No missing actions</Text>
                  <Text style={styles.uploadEmptyDesc}>{missingActions.length === 0 ? 'All checklist, eligibility, and document requirements are complete.' : 'Nothing remaining in this category. Check another tab or finish your assessment.'}</Text>
                </View>
              ) : filteredMissingActions.map((action) => (
                <PriorityActionCard key={action.key} action={action} onDone={() => resolveMissingAction(action)} onOpen={() => openMissingAction(action)} />
              ))}

              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>How this list is built</Text>
                <Text style={styles.noteText}>Missing actions come from unchecked translation checklist items, unmet eligibility requirements, and documents not marked as completed. Marking an item done updates its original checklist.</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setScreen('priorityChecklist')}><Text style={styles.primaryBtnText}>Prioritize Follow-Up Actions</Text></TouchableOpacity>
            </>
          )}

          {screen === 'assessment' && (
            <>
              <View style={styles.dashboardHero}>
                <Text style={styles.dashEyebrow}>Checklist Assessment</Text>
                <Text style={styles.dashWelcome}>Confirm requirements</Text>
                <Text style={styles.dashSub}>Review each requirement, confirm what is in place, then view your assessment summary.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Assessment status</Text>
                  <Text style={styles.langSelectedValue}>{assessmentReady ? 'All requirements confirmed' : `${assessmentConfirmed} of ${assessmentTotal} confirmed`}</Text>
                </View>
                <View style={[styles.reqDocsTrack, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                  <View style={[styles.reqDocsTrackFill, { width: `${assessmentPercent}%` }]} />
                </View>
              </View>

              <View style={styles.langTabs}>
                <TouchableOpacity style={[styles.langTab, assessmentTab === 'requirements' && styles.langTabActive]} onPress={() => setAssessmentTab('requirements')}>
                  <Text style={[styles.langTabText, assessmentTab === 'requirements' && styles.langTabTextActive]}>Requirements ({assessmentTotal})</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.langTab, assessmentTab === 'summary' && styles.langTabActive]} onPress={() => setAssessmentTab('summary')}>
                  <Text style={[styles.langTabText, assessmentTab === 'summary' && styles.langTabTextActive]}>Assessment Summary</Text>
                </TouchableOpacity>
              </View>

              {assessmentTab === 'requirements' ? (
                <>
                  {ASSESSMENT_SECTIONS.map((section) => {
                    const sectionConfirmed = section.items.filter((item) => assessmentAnswers[item.id]).length;
                    return (
                      <View key={section.id} style={styles.checklistCard}>
                        <View style={styles.assessSectionHeader}>
                          <View style={[styles.assessSectionIcon, { backgroundColor: section.tint }]}><Text style={[styles.assessSectionIconText, { color: section.color }]}>{section.icon}</Text></View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.assessSectionTitle}>{section.title}</Text>
                            <Text style={styles.assessSectionSub}>{section.subtitle}</Text>
                          </View>
                          <View style={[styles.countPill, { backgroundColor: section.tint }]}><Text style={[styles.countPillText, { color: section.color }]}>{sectionConfirmed}/{section.items.length}</Text></View>
                        </View>
                        <View style={styles.divider} />
                        {section.items.map((item, index) => {
                          const isDone = !!assessmentAnswers[item.id];
                          return (
                            <TouchableOpacity key={item.id} style={[styles.itemRow, index === section.items.length - 1 && { borderBottomWidth: 0 }]} activeOpacity={0.8} onPress={() => toggleAssessmentItem(item.id)}>
                              <View style={[styles.checkbox, isDone && { backgroundColor: section.color, borderColor: section.color }]}>{isDone && <Text style={styles.checkmark}>✓</Text>}</View>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.eligItemTitle, isDone && styles.itemTextDone]}>{item.title}</Text>
                                <Text style={styles.eligItemDesc}>{item.desc}</Text>
                              </View>
                              <Text style={[styles.assessConfirmText, isDone && { color: section.color }]}>{isDone ? 'Confirmed' : 'Confirm'}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    );
                  })}
                  <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setAssessmentTab('summary')}><Text style={styles.primaryBtnText}>View Assessment Summary</Text></TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={styles.eligStatusCard}>
                    <View style={[styles.eligStatusIcon, { backgroundColor: assessmentReady ? '#DCFCE7' : assessmentConfirmed ? '#FEF3C7' : '#EEF2F7' }]}>
                      <Text style={[styles.eligStatusIconText, { color: assessmentReady ? '#047857' : assessmentConfirmed ? '#B45309' : '#64748B' }]}>{assessmentReady ? '✓' : assessmentConfirmed ? '…' : '!'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.eligStatusTitle}>{assessmentReady ? 'Assessment complete — ready to submit' : assessmentConfirmed ? 'Assessment in progress' : 'Assessment not started'}</Text>
                      <Text style={styles.eligStatusDesc}>{assessmentReady ? 'All requirements are confirmed. Your documents meet the checklist for translation submission.' : `You have confirmed ${assessmentConfirmed} of ${assessmentTotal} requirements. ${assessmentRemaining} still need attention.`}</Text>
                    </View>
                  </View>

                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Assessment summary</Text><Text style={styles.sectionHint}>{assessmentPercent}% complete</Text></View>
                  <View style={styles.checklistCard}>
                    <View style={styles.reqDocsCounts}>
                      <View style={styles.assessCountBox}><Text style={styles.assessCountValue}>{assessmentPercent}%</Text><Text style={styles.assessCountLabel}>Score</Text></View>
                      <View style={styles.assessCountBox}><Text style={[styles.assessCountValue, { color: '#047857' }]}>{assessmentConfirmed}</Text><Text style={styles.assessCountLabel}>Confirmed</Text></View>
                      <View style={styles.assessCountBox}><Text style={[styles.assessCountValue, { color: '#C2650A' }]}>{assessmentRemaining}</Text><Text style={styles.assessCountLabel}>Remaining</Text></View>
                    </View>
                    <View style={styles.divider} />
                    {ASSESSMENT_SECTIONS.map((section, index) => {
                      const done = section.items.filter((item) => assessmentAnswers[item.id]).length;
                      const pct = Math.round((done / section.items.length) * 100);
                      return (
                        <View key={section.id} style={[styles.assessSummaryRow, index === ASSESSMENT_SECTIONS.length - 1 && { borderBottomWidth: 0 }]}>
                          <View style={styles.docListTop}><Text style={styles.reqDocTitle}>{section.title}</Text><Text style={[styles.docListPct, { color: section.color }]}>{pct}%</Text></View>
                          <Text style={styles.assessSummaryMeta}>{done} of {section.items.length} requirements confirmed</Text>
                          <View style={styles.miniTrack}><View style={[styles.miniTrackFill, { width: `${pct}%`, backgroundColor: section.color }]} /></View>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Items needing attention</Text><Text style={styles.sectionHint}>{assessmentPendingItems.length} remaining</Text></View>
                  <View style={styles.checklistCard}>
                    {assessmentPendingItems.length === 0 ? (
                      <Text style={styles.reqDocsEmpty}>All requirements are confirmed. Nothing left to review.</Text>
                    ) : assessmentPendingItems.map((item, index) => (
                      <View key={item.id} style={[styles.assessPendingRow, index === assessmentPendingItems.length - 1 && { borderBottomWidth: 0 }]}>
                        <View style={styles.reqDocBadge}><Text style={styles.reqDocBadgeText}>!</Text></View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.reqDocTitle}>{item.title}</Text>
                          <Text style={styles.assessSummaryMeta}>{item.sectionTitle} · {item.desc}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.noteBox}>
                    <Text style={styles.noteTitle}>About this assessment</Text>
                    <Text style={styles.noteText}>This is a self-check to help you prepare. Final acceptance depends on the office or country receiving your translation.</Text>
                  </View>
                  <TouchableOpacity style={[styles.primaryBtn, { marginTop: 16 }]} activeOpacity={0.9} onPress={() => setAssessmentTab('requirements')}><Text style={styles.primaryBtnText}>Review Requirements</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.logoutBtn, { marginTop: 12 }]} activeOpacity={0.9} onPress={resetAssessment}><Text style={styles.logoutBtnText}>Reset Assessment</Text></TouchableOpacity>
                </>
              )}
            </>
          )}

          {screen === 'language' && (
            <>
              <View style={styles.langHero}>
                <Text style={styles.dashEyebrow}>Language Selection</Text>
                <Text style={styles.dashWelcome}>Preferred language</Text>
                <Text style={styles.dashSub}>Choose a language from commonly used Indian and international options.</Text>
                <View style={styles.langSelectedBar}>
                  <Text style={styles.langSelectedLabel}>Currently selected</Text>
                  <Text style={styles.langSelectedValue}>{selectedLanguage.name} · {selectedLanguage.native}</Text>
                </View>
              </View>
              <TextInput value={langQuery} onChangeText={setLangQuery} placeholder="Search language..." placeholderTextColor="#8A94A6" style={styles.search} />
              <View style={styles.langTabs}>
                {['All', 'Indian', 'International'].map((group) => (
                  <TouchableOpacity key={group} style={[styles.langTab, langGroup === group && styles.langTabActive]} onPress={() => setLangGroup(group)}>
                    <Text style={[styles.langTabText, langGroup === group && styles.langTabTextActive]}>{group}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {filteredLanguages.length === 0 ? (
                <View style={[styles.uploadEmptyCard, { marginBottom: 18 }]}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>◎</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No matching languages</Text>
                  <Text style={styles.uploadEmptyDesc}>Try searching by another name or switch the category tab to All.</Text>
                </View>
              ) : (
              <View style={styles.langGrid}>
                {filteredLanguages.map((lang) => { const active = lang.code === languageCode; return (
                  <TouchableOpacity key={lang.code} style={[styles.langCard, active && styles.langCardActive]} activeOpacity={0.9} onPress={() => setLanguageCode(lang.code)}>
                    <View style={styles.langCardTop}>
                      <Text style={styles.langNative}>{lang.native}</Text>
                      {active && <View style={styles.langCheck}><Text style={styles.langCheckText}>✓</Text></View>}
                    </View>
                    <Text style={[styles.langName, active && styles.langNameActive]}>{lang.name}</Text>
                    <Text style={styles.langGroup}>{lang.group}</Text>
                  </TouchableOpacity>
                ); })}
              </View>
              )}
              <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={() => setScreen('profile')}><Text style={styles.primaryBtnText}>Save & Continue</Text></TouchableOpacity>
            </>
          )}

          {screen === 'profile' && (
            <>
              <View style={styles.profileCard}>
                <View style={styles.profileAvatar}><Text style={styles.profileAvatarText}>{firstName.charAt(0).toUpperCase()}</Text></View>
                <Text style={styles.profileName}>{user?.name || 'Reviewer'}</Text>
                <Text style={styles.profileEmail}>{settings.showEmail ? (user?.email || 'No email provided') : 'Email hidden by privacy setting'}</Text>
                <View style={styles.profileBadge}><Text style={styles.profileBadgeText}>TransCheck Member</Text></View>
                <TouchableOpacity style={styles.profileEditBtn} activeOpacity={0.9} onPress={editingProfile ? () => setEditingProfile(false) : startEditingProfile}>
                  <Text style={styles.profileEditBtnText}>{editingProfile ? 'Cancel Editing' : 'Edit Profile'}</Text>
                </TouchableOpacity>
              </View>

              {editingProfile ? (
                <View style={styles.checklistCard}>
                  <Text style={styles.profileSectionTitle}>Edit profile information</Text>
                  {profileStatus ? <Text style={[styles.saveStatusText, profileStatus.includes('successfully') ? styles.saveStatusTextOk : styles.saveStatusTextErr]}>{profileStatus}</Text> : null}
                  <Text style={styles.label}>Full name</Text>
                  <TextInput value={profileName} onChangeText={setProfileName} placeholder="Enter your full name" placeholderTextColor="#8A94A6" style={styles.input} />
                  <Text style={styles.label}>Email address</Text>
                  <TextInput value={profileEmail} onChangeText={setProfileEmail} placeholder="Enter your email address" placeholderTextColor="#8A94A6" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
                  <TouchableOpacity style={styles.primaryBtn} activeOpacity={0.9} onPress={handleSaveProfile}><Text style={styles.primaryBtnText}>Save Profile</Text></TouchableOpacity>
                </View>
              ) : (
                <>
                  {profileStatus ? <Text style={[styles.saveStatusText, profileStatus.includes('successfully') ? styles.saveStatusTextOk : styles.saveStatusTextErr]}>{profileStatus}</Text> : null}
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>Account overview</Text>
                    <Row label="Name" value={user?.name || '-'} />
                    <Row label="Email" value={settings.showEmail ? (user?.email || '-') : 'Hidden'} />
                    <Row label="Preferred language" value={`${selectedLanguage.name} (${selectedLanguage.native})`} />
                    <Row label="Documents available" value={String(DOCUMENTS.length)} />
                    <Row label="Checklist progress" value={`${progress}%`} last />
                  </View>
                </>
              )}

              <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Saved checklists</Text><Text style={styles.sectionHint}>{settings.saveHistory ? `${savedChecklists.length} saved` : 'Hidden by privacy setting'}</Text></View>
              {!settings.saveHistory ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>▣</Text></View>
                  <Text style={styles.uploadEmptyTitle}>Saved checklists hidden</Text>
                  <Text style={styles.uploadEmptyDesc}>Turn on saved checklists in Settings to view your saved copies here.</Text>
                </View>
              ) : savedChecklists.length === 0 ? (
                <View style={styles.uploadEmptyCard}>
                  <View style={styles.uploadEmptyIcon}><Text style={styles.uploadEmptyIconText}>▣</Text></View>
                  <Text style={styles.uploadEmptyTitle}>No saved checklists yet</Text>
                  <Text style={styles.uploadEmptyDesc}>Save completed and pending checklist tasks to see them listed here.</Text>
                  <TouchableOpacity style={[styles.primaryBtn, { marginTop: 14 }]} activeOpacity={0.9} onPress={() => { setSaveTab('save'); setSaveStatus(''); setScreen('saveChecklist'); }}><Text style={styles.primaryBtnText}>Save a Checklist</Text></TouchableOpacity>
                </View>
              ) : savedChecklists.map((entry) => (
                <View key={entry.id} style={styles.missCard}>
                  <View style={styles.savedTop}>
                    <View style={styles.savedTypeBadge}><Text style={styles.savedTypeText}>{(entry.type || 'Both').toUpperCase()}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.savedTitle}>{entry.title}</Text>
                      <Text style={styles.savedMeta}>{entry.savedAt} · {entry.percent ?? 0}% complete</Text>
                    </View>
                  </View>
                  <Text style={styles.savedCounts}>{(entry.completed || []).length} completed · {(entry.pending || []).length} pending</Text>
                  <View style={styles.savedActions}>
                    <TouchableOpacity style={styles.savedActionBtn} activeOpacity={0.8} onPress={() => { setSaveTab('saved'); setExpandedSavedId(entry.id); setSaveStatus(''); setScreen('saveChecklist'); }}><Text style={styles.savedActionBtnText}>View Tasks</Text></TouchableOpacity>
                    <TouchableOpacity style={styles.savedActionBtn} activeOpacity={0.8} onPress={() => handleDownloadChecklist(entry)}><Text style={styles.savedActionBtnText}>Download PDF</Text></TouchableOpacity>
                  </View>
                </View>
              ))}

              <ServiceCard icon="◎" iconBg="#FFF5EA" iconColor="#C2650A" title="Change Language" desc={`Current: ${selectedLanguage.name}. Tap to pick another language.`} onPress={openLanguage} />
              <ServiceCard icon="⚙" iconBg="#EEF2F7" iconColor="#334155" title="Settings" desc="Manage language, notifications, privacy, and your account." onPress={() => { setProfileStatus(''); setScreen('settings'); }} />
              <ServiceCard icon="?" iconBg="#ECFDF5" iconColor="#047857" title="Help & Support" desc="Read frequently asked questions or contact support." onPress={() => { setSupportStatus(''); setScreen('helpSupport'); }} />
              <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.9} onPress={() => confirmAction('Log out', 'Are you sure you want to log out?', handleLogout, 'Log Out')}><Text style={styles.logoutBtnText}>Log Out</Text></TouchableOpacity>
            </>
          )}

          <Text style={styles.footer}>TransCheck • Built for accurate public document translation</Text>
        </ScrollView>

        <View style={styles.bottomNav}>
          <NavItem label="Home" icon="⌂" active={screen === 'home'} onPress={() => setScreen('home')} />
          <NavItem label="Eligibility" icon="✓" active={screen === 'eligibility'} onPress={() => setScreen('eligibility')} />
          <NavItem label="Required" icon="☑" active={screen === 'requiredDocuments'} onPress={() => setScreen('requiredDocuments')} />
          <NavItem label="Checklist" icon="▤" active={screen === 'checklist'} onPress={() => setScreen('checklist')} />
          <NavItem label="Documents" icon="▦" active={screen === 'documents'} onPress={() => setScreen('documents')} />
          <NavItem label="Profile" icon="●" active={screen === 'profile'} onPress={() => setScreen('profile')} />
        </View>
      </View>
    </SafeAreaView>
  );
}

function ServiceCard({ icon, iconBg, iconColor, title, desc, onPress }) {
  return (
    <TouchableOpacity style={styles.serviceCard} activeOpacity={0.9} onPress={onPress}>
      <View style={[styles.serviceIcon, { backgroundColor: iconBg }]}><Text style={[styles.serviceIconText, { color: iconColor }]}>{icon}</Text></View>
      <View style={{ flex: 1 }}><Text style={styles.serviceTitle}>{title}</Text><Text style={styles.serviceDesc}>{desc}</Text></View>
      <Text style={styles.serviceArrow}>›</Text>
    </TouchableOpacity>
  );
}
function Row({ label, value, last }) { return <View style={[styles.profileRow, last && { borderBottomWidth: 0 }]}><Text style={styles.profileRowLabel}>{label}</Text><Text style={styles.profileRowValue}>{value}</Text></View>; }
function SettingToggleRow({ title, desc, value, onToggle, last }) {
  return (
    <TouchableOpacity style={[styles.settingRow, last && { borderBottomWidth: 0 }]} activeOpacity={0.8} onPress={onToggle}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDesc}>{desc}</Text>
      </View>
      <View style={[styles.settingSwitch, value && styles.settingSwitchOn]}>
        <View style={[styles.settingSwitchThumb, value && styles.settingSwitchThumbOn]} />
      </View>
    </TouchableOpacity>
  );
}
function NavItem({ label, icon, active, onPress }) { return <TouchableOpacity style={styles.navItem} onPress={onPress} activeOpacity={0.8}><View style={[styles.navIconWrap, active && styles.navIconWrapActive]}><Text style={[styles.navIcon, active && styles.navIconActive]}>{icon}</Text></View><Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text></TouchableOpacity>; }
function Feature({ text }) { return <View style={styles.featureRow}><View style={styles.featureIcon}><Text style={styles.featureIconText}>✓</Text></View><Text style={styles.featureText}>{text}</Text></View>; }
function Stat({ label, value }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
function PriorityActionCard({ action, onDone, onOpen }) {
  const meta = PRIORITY_META[action.priority];
  return (
    <View style={styles.missCard}>
      <View style={styles.missTop}>
        <View style={[styles.missBadge, { backgroundColor: meta.tint }]}><Text style={[styles.missBadgeText, { color: meta.color }]}>{meta.badge}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.missSource}>{action.group} · {action.sourceTitle}</Text>
          <Text style={styles.missTitle}>{action.title}</Text>
        </View>
      </View>
      <View style={styles.missStep}>
        <Text style={styles.missStepLabel}>How to complete</Text>
        <Text style={styles.missStepText}>{action.instruction}</Text>
      </View>
      <View style={styles.missActions}>
        <TouchableOpacity style={styles.missDoneBtn} activeOpacity={0.8} onPress={onDone}><Text style={styles.missDoneBtnText}>✓ Mark Done</Text></TouchableOpacity>
        <TouchableOpacity style={styles.missOpenBtn} activeOpacity={0.8} onPress={onOpen}><Text style={styles.missOpenBtnText}>Open ›</Text></TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#F6F8FB'}, appShell:{flex:1}, page:{padding:20,paddingBottom:100},
  welcomeSafe:{flex:1,backgroundColor:'#F4F8FF'}, welcomePage:{flex:1,paddingHorizontal:24,paddingTop:20,paddingBottom:28,justifyContent:'space-between',backgroundColor:'#F4F8FF'},
  welcomeTop:{alignItems:'flex-start'}, welcomeBadge:{backgroundColor:'#EAF2FF',paddingHorizontal:12,paddingVertical:8,borderRadius:999,borderWidth:1,borderColor:'#D6E6FF'}, welcomeBadgeText:{color:'#1D4ED8',fontSize:12,fontWeight:'700'},
  welcomeHero:{alignItems:'center',paddingHorizontal:8}, logoWrap:{marginBottom:28}, logoOuter:{width:120,height:120,borderRadius:36,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',shadowColor:'#1D4ED8',shadowOpacity:0.15,shadowRadius:24,shadowOffset:{width:0,height:10},elevation:6,borderWidth:1,borderColor:'#E3ECFB'},
  logoInner:{width:84,height:84,borderRadius:26,backgroundColor:'#1D4ED8',alignItems:'center',justifyContent:'center'}, logoText:{color:'#FFFFFF',fontSize:34,fontWeight:'800',letterSpacing:1},
  welcomeName:{fontSize:42,fontWeight:'800',color:'#102A56',letterSpacing:-1,marginBottom:14,textAlign:'center'}, welcomeIntro:{fontSize:18,lineHeight:28,color:'#27406A',textAlign:'center',fontWeight:'600',marginBottom:10}, welcomeSub:{fontSize:15,lineHeight:24,color:'#5E6F8D',textAlign:'center',marginBottom:28,maxWidth:320},
  featureList:{width:'100%',gap:14,marginTop:4}, featureRow:{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',paddingVertical:14,paddingHorizontal:14,borderRadius:16,borderWidth:1,borderColor:'#E6EDF8'}, featureIcon:{width:28,height:28,borderRadius:9,backgroundColor:'#EAF2FF',alignItems:'center',justifyContent:'center',marginRight:12}, featureIconText:{color:'#1D4ED8',fontSize:14,fontWeight:'800'}, featureText:{flex:1,fontSize:14,color:'#334A70',lineHeight:20,fontWeight:'500'},
  welcomeBottom:{paddingTop:24}, getStartedBtn:{backgroundColor:'#1D4ED8',paddingVertical:17,borderRadius:16,alignItems:'center',justifyContent:'center',shadowColor:'#1D4ED8',shadowOpacity:0.28,shadowRadius:12,shadowOffset:{width:0,height:6},elevation:4}, getStartedText:{color:'#FFFFFF',fontSize:17,fontWeight:'800',letterSpacing:0.2}, welcomeFoot:{marginTop:16,textAlign:'center',color:'#6B7C99',fontSize:13,fontWeight:'500'},
  authSafe:{flex:1,backgroundColor:'#F4F8FF'}, authPage:{padding:24,paddingBottom:32,flexGrow:1}, backLink:{alignSelf:'flex-start',paddingVertical:8,marginBottom:10}, backLinkText:{color:'#1D4ED8',fontSize:14,fontWeight:'700'},
  authHeader:{alignItems:'center',marginBottom:24,marginTop:10}, authLogo:{width:64,height:64,borderRadius:20,backgroundColor:'#1D4ED8',alignItems:'center',justifyContent:'center',marginBottom:18}, authLogoText:{color:'#FFFFFF',fontSize:24,fontWeight:'800'}, authTitle:{fontSize:30,fontWeight:'800',color:'#102A56',marginBottom:8,textAlign:'center'}, authSubtitle:{fontSize:15,color:'#5E6F8D',textAlign:'center',lineHeight:22,maxWidth:300},
  authCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,borderWidth:1,borderColor:'#E3EAF5',shadowColor:'#1A2B4C',shadowOpacity:0.06,shadowRadius:16,shadowOffset:{width:0,height:8},elevation:2}, fieldGroup:{marginBottom:16}, label:{fontSize:13,fontWeight:'700',color:'#24344A',marginBottom:8}, input:{backgroundColor:'#F8FAFD',borderWidth:1,borderColor:'#D9E5F5',borderRadius:14,paddingHorizontal:16,paddingVertical:Platform.OS==='ios'?14:12,fontSize:15,color:'#142033'},
  errorText:{color:'#DC2626',fontSize:13,marginBottom:12,fontWeight:'500'}, primaryBtn:{backgroundColor:'#1D4ED8',paddingVertical:16,borderRadius:14,alignItems:'center',justifyContent:'center',marginTop:6,shadowColor:'#1D4ED8',shadowOpacity:0.2,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:3}, primaryBtnText:{color:'#FFFFFF',fontSize:16,fontWeight:'800'}, secondaryBtn:{backgroundColor:'#FFFFFF',paddingVertical:15,borderRadius:14,alignItems:'center',justifyContent:'center',marginTop:10,borderWidth:1,borderColor:'#1D4ED8'}, secondaryBtnText:{color:'#1D4ED8',fontSize:15,fontWeight:'800'}, switchRow:{flexDirection:'row',justifyContent:'center',marginTop:18,flexWrap:'wrap'}, switchText:{color:'#5E6F8D',fontSize:14}, switchLink:{color:'#1D4ED8',fontSize:14,fontWeight:'700'}, authFoot:{marginTop:22,textAlign:'center',color:'#6B7C99',fontSize:13,lineHeight:20},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',marginBottom:20,gap:12}, brandRow:{flexDirection:'row',alignItems:'center',gap:12,flex:1}, logoMark:{width:44,height:44,borderRadius:14,backgroundColor:'#1D4ED8',alignItems:'center',justifyContent:'center'}, logoMarkText:{color:'#FFFFFF',fontSize:22,fontWeight:'800'}, brand:{fontSize:26,fontWeight:'800',color:'#142033',letterSpacing:-0.5}, tagline:{fontSize:13,color:'#6B778C',marginTop:2}, badge:{backgroundColor:'#EDF4FF',paddingHorizontal:10,paddingVertical:7,borderRadius:999,borderWidth:1,borderColor:'#D7E6FF'}, badgeText:{color:'#1D4ED8',fontSize:11,fontWeight:'700'},
  dashboardHero:{backgroundColor:'#1D4ED8',borderRadius:26,padding:22,marginBottom:22,shadowColor:'#1D4ED8',shadowOpacity:0.25,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:5}, dashEyebrow:{color:'#BFDBFE',fontSize:12,fontWeight:'700',textTransform:'uppercase',letterSpacing:1,marginBottom:8}, dashWelcome:{color:'#FFFFFF',fontSize:30,fontWeight:'800',marginBottom:8,letterSpacing:-0.5}, dashSub:{color:'#DBEAFE',fontSize:14,lineHeight:22,marginBottom:18}, dashStatsRow:{flexDirection:'row',gap:12}, dashStatCard:{flex:1,backgroundColor:'rgba(255,255,255,0.14)',borderRadius:16,padding:14,borderWidth:1,borderColor:'rgba(255,255,255,0.18)'}, dashStatValue:{color:'#FFFFFF',fontSize:22,fontWeight:'800',marginBottom:4}, dashStatLabel:{color:'#DBEAFE',fontSize:12,fontWeight:'600'},
  sectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',marginBottom:12}, sectionTitle:{fontSize:18,fontWeight:'800',color:'#142033'}, sectionHint:{fontSize:12,color:'#6B778C',fontWeight:'500'},
  serviceCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:12,flexDirection:'row',alignItems:'center',gap:14,shadowColor:'#1A2B4C',shadowOpacity:0.04,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1}, serviceIcon:{width:52,height:52,borderRadius:16,alignItems:'center',justifyContent:'center'}, serviceIconText:{fontSize:22,fontWeight:'800'}, serviceTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:4}, serviceDesc:{fontSize:13,color:'#65758A',lineHeight:19}, serviceArrow:{fontSize:28,color:'#9AA8BC',fontWeight:'300',marginLeft:4},
  quickCard:{backgroundColor:'#F8FBFF',borderRadius:20,padding:18,borderWidth:1,borderColor:'#DCE9FA',marginTop:8}, quickHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8}, quickTitle:{fontSize:15,fontWeight:'800',color:'#1B355D'}, quickPill:{backgroundColor:'#E3EEFF',paddingHorizontal:10,paddingVertical:4,borderRadius:999}, quickPillText:{color:'#1D4ED8',fontSize:11,fontWeight:'700'}, quickText:{fontSize:14,color:'#5E6F8D',lineHeight:22},
  heroCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,marginBottom:22,borderWidth:1,borderColor:'#E7EBF2',shadowColor:'#1A2B4C',shadowOpacity:0.06,shadowRadius:16,shadowOffset:{width:0,height:8},elevation:2}, heroTop:{flexDirection:'row',alignItems:'center',gap:16}, heroLabel:{fontSize:12,fontWeight:'700',color:'#1D4ED8',textTransform:'uppercase',letterSpacing:0.8,marginBottom:6}, heroTitle:{fontSize:30,fontWeight:'800',color:'#142033',marginBottom:6,letterSpacing:-0.5}, heroSub:{fontSize:14,color:'#5F6C80',lineHeight:20,paddingRight:8}, progressRing:{width:72,height:72,borderRadius:36,backgroundColor:'#F1F6FF',borderWidth:6,borderColor:'#CFE0FF',alignItems:'center',justifyContent:'center'}, progressRingText:{fontSize:16,fontWeight:'800',color:'#1D4ED8'}, track:{height:10,backgroundColor:'#EDF1F6',borderRadius:999,marginTop:18,overflow:'hidden'}, trackFill:{height:'100%',backgroundColor:'#2F6BFF',borderRadius:999}, heroStats:{flexDirection:'row',marginTop:18,gap:10},
  stat:{flex:1,backgroundColor:'#F8FAFC',borderRadius:14,paddingVertical:12,paddingHorizontal:10,alignItems:'center',borderWidth:1,borderColor:'#EEF2F7'}, statValue:{fontSize:20,fontWeight:'800',color:'#142033'}, statLabel:{fontSize:12,color:'#6B778C',marginTop:4,fontWeight:'600'},
  search:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E2E8F0',borderRadius:14,paddingHorizontal:16,paddingVertical:Platform.OS==='ios'?14:12,fontSize:14,color:'#142033',marginBottom:14}, docRow:{paddingBottom:6,gap:12}, docCard:{width:150,backgroundColor:'#FBFCFE',borderRadius:18,padding:14,borderWidth:1,borderColor:'#E6EBF2',marginRight:12,minHeight:118}, docIcon:{width:38,height:38,borderRadius:12,alignItems:'center',justifyContent:'center',marginBottom:14}, docDot:{width:12,height:12,borderRadius:6}, docTitle:{fontSize:15,fontWeight:'700',color:'#1C2A3A',marginBottom:4}, docMeta:{fontSize:12,color:'#6B778C',fontWeight:'500'}, activeBar:{position:'absolute',bottom:10,left:14,right:14,height:3,borderRadius:999},
  infoCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,marginTop:16,borderWidth:1,borderColor:'#E7EBF2',shadowColor:'#1A2B4C',shadowOpacity:0.05,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2}, infoHeader:{flexDirection:'row',alignItems:'center',gap:12,marginBottom:12}, infoIcon:{width:38,height:38,borderRadius:12,alignItems:'center',justifyContent:'center'}, infoIconText:{fontSize:18,fontWeight:'800',color:'#1D4ED8',fontStyle:'italic'}, infoLabel:{fontSize:12,fontWeight:'700',color:'#6B778C',textTransform:'uppercase',letterSpacing:0.8,marginBottom:2}, infoTitle:{fontSize:20,fontWeight:'800',color:'#142033'}, infoPurpose:{fontSize:14,color:'#4A5A72',lineHeight:22}, infoDivider:{height:1,backgroundColor:'#EDF1F5',marginVertical:14}, infoReqTitle:{fontSize:14,fontWeight:'800',color:'#1B355D',marginBottom:10}, reqRow:{flexDirection:'row',alignItems:'flex-start',gap:10,marginBottom:10}, reqBullet:{width:7,height:7,borderRadius:4,marginTop:7}, reqText:{flex:1,fontSize:14,color:'#3E4F66',lineHeight:21},
  checklistCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,marginTop:16,borderWidth:1,borderColor:'#E7EBF2',shadowColor:'#1A2B4C',shadowOpacity:0.05,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2}, checklistHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',gap:12}, checklistLabel:{fontSize:12,fontWeight:'700',color:'#6B778C',textTransform:'uppercase',letterSpacing:0.8,marginBottom:4}, checklistTitle:{fontSize:24,fontWeight:'800',color:'#142033',marginBottom:4}, checklistSub:{fontSize:14,color:'#5F6C80'}, countPill:{paddingHorizontal:12,paddingVertical:8,borderRadius:999}, countPillText:{fontSize:13,fontWeight:'800'}, divider:{height:1,backgroundColor:'#EDF1F5',marginVertical:16}, itemRow:{flexDirection:'row',alignItems:'flex-start',paddingVertical:12,gap:14,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, checkbox:{width:24,height:24,borderRadius:8,borderWidth:2,borderColor:'#C9D5E3',backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center',marginTop:1}, checkmark:{color:'#FFFFFF',fontSize:14,fontWeight:'800',lineHeight:16}, itemText:{fontSize:15,color:'#24344A',lineHeight:22,flex:1}, itemTextDone:{color:'#7A8699',textDecorationLine:'line-through'}, noteBox:{marginTop:18,backgroundColor:'#F7FAFC',borderRadius:16,padding:14,borderWidth:1,borderColor:'#EDF2F7'}, noteTitle:{fontSize:13,fontWeight:'700',color:'#334155',marginBottom:4}, noteText:{fontSize:13,color:'#64748B',lineHeight:19},
  docListCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:12,flexDirection:'row',gap:14,alignItems:'flex-start'}, docListIcon:{width:48,height:48,borderRadius:14,alignItems:'center',justifyContent:'center'}, docListTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:2}, docListTitle:{fontSize:16,fontWeight:'800',color:'#17253A'}, docListPct:{fontSize:13,fontWeight:'800'}, docListSub:{fontSize:13,color:'#65758A',marginBottom:10}, miniTrack:{height:7,backgroundColor:'#EDF2F7',borderRadius:999,overflow:'hidden',marginBottom:8}, miniTrackFill:{height:'100%',borderRadius:999}, docListMeta:{fontSize:12,color:'#6B778C',fontWeight:'500'},
  profileCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:24,alignItems:'center',borderWidth:1,borderColor:'#E7EBF2',marginBottom:16}, profileAvatar:{width:76,height:76,borderRadius:26,backgroundColor:'#1D4ED8',alignItems:'center',justifyContent:'center',marginBottom:14}, profileAvatarText:{color:'#FFFFFF',fontSize:30,fontWeight:'800'}, profileName:{fontSize:24,fontWeight:'800',color:'#142033',marginBottom:4}, profileEmail:{fontSize:14,color:'#6B778C',marginBottom:14}, profileBadge:{backgroundColor:'#EDF4FF',paddingHorizontal:12,paddingVertical:8,borderRadius:999}, profileBadgeText:{color:'#1D4ED8',fontSize:12,fontWeight:'700'}, profileSection:{backgroundColor:'#FFFFFF',borderRadius:20,padding:18,borderWidth:1,borderColor:'#E7EBF2',marginBottom:16}, profileSectionTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:8}, profileRow:{flexDirection:'row',justifyContent:'space-between',gap:16,paddingVertical:14,borderBottomWidth:1,borderBottomColor:'#F0F3F7'}, profileRowLabel:{fontSize:14,color:'#65758A'}, profileRowValue:{fontSize:14,color:'#16253B',fontWeight:'700',flex:1,textAlign:'right'}, logoutBtn:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#F1CACA',paddingVertical:15,borderRadius:14,alignItems:'center'}, logoutBtnText:{color:'#D14343',fontSize:15,fontWeight:'700'},
  bottomNav:{position:'absolute',left:0,right:0,bottom:0,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#E6EBF2',flexDirection:'row',paddingHorizontal:10,paddingTop:10,paddingBottom:Platform.OS==='ios'?24:12}, navItem:{flex:1,alignItems:'center',justifyContent:'center'}, navIconWrap:{width:42,height:34,borderRadius:12,alignItems:'center',justifyContent:'center',marginBottom:4}, navIconWrapActive:{backgroundColor:'#EAF2FF'}, navIcon:{fontSize:18,color:'#7A879A',fontWeight:'700'}, navIconActive:{color:'#1D4ED8'}, navLabel:{fontSize:11,color:'#7A879A',fontWeight:'600'}, navLabelActive:{color:'#1D4ED8',fontWeight:'700'},
  categoryCard:{backgroundColor:'#FBFCFE',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E6EBF2',marginBottom:12,flexDirection:'row',alignItems:'center',gap:14}, categoryIcon:{width:50,height:50,borderRadius:15,alignItems:'center',justifyContent:'center'}, categoryIconText:{fontSize:22,fontWeight:'800'}, categoryTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:4}, categorySub:{fontSize:13,color:'#65758A',lineHeight:19}, categoryRadio:{width:22,height:22,borderRadius:11,borderWidth:2,borderColor:'#C9D5E3',alignItems:'center',justifyContent:'center'}, categoryRadioDot:{width:10,height:10,borderRadius:5}, docOptionCard:{backgroundColor:'#FFFFFF',borderRadius:18,padding:16,borderWidth:1,borderColor:'#E6EBF2',marginBottom:12,flexDirection:'row',alignItems:'center',gap:12},
  langHero:{backgroundColor:'#1D4ED8',borderRadius:26,padding:22,marginBottom:18,shadowColor:'#1D4ED8',shadowOpacity:0.25,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:5}, langSelectedBar:{backgroundColor:'rgba(255,255,255,0.14)',borderRadius:16,padding:14,borderWidth:1,borderColor:'rgba(255,255,255,0.18)'}, langSelectedLabel:{color:'#BFDBFE',fontSize:11,fontWeight:'700',textTransform:'uppercase',letterSpacing:0.8,marginBottom:4}, langSelectedValue:{color:'#FFFFFF',fontSize:17,fontWeight:'800'},
  langTabs:{flexDirection:'row',gap:8,marginBottom:14}, langTab:{flex:1,paddingVertical:10,borderRadius:12,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E2E8F0',alignItems:'center'}, langTabActive:{backgroundColor:'#EAF2FF',borderColor:'#1D4ED8'}, langTabText:{fontSize:13,fontWeight:'700',color:'#64748B'}, langTabTextActive:{color:'#1D4ED8'},
  langGrid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:12,marginBottom:18}, langCard:{width:'47%',backgroundColor:'#FFFFFF',borderRadius:18,padding:14,borderWidth:1,borderColor:'#E6EBF2',minHeight:104}, langCardActive:{borderColor:'#1D4ED8',backgroundColor:'#F5F9FF'}, langCardTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:8}, langNative:{fontSize:18,fontWeight:'700',color:'#16253B',flex:1}, langCheck:{width:22,height:22,borderRadius:11,backgroundColor:'#1D4ED8',alignItems:'center',justifyContent:'center'}, langCheckText:{color:'#FFFFFF',fontSize:12,fontWeight:'800'}, langName:{fontSize:14,fontWeight:'800',color:'#24344A'}, langNameActive:{color:'#1D4ED8'}, langGroup:{fontSize:11,color:'#7A879A',marginTop:3,fontWeight:'600'},
  eligHero:{backgroundColor:'#047857',borderRadius:26,padding:22,marginBottom:18,shadowColor:'#047857',shadowOpacity:0.25,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:5}, eligStatusCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:18,flexDirection:'row',gap:14,alignItems:'flex-start'}, eligStatusIcon:{width:46,height:46,borderRadius:14,alignItems:'center',justifyContent:'center'}, eligStatusIconText:{fontSize:20,fontWeight:'800'}, eligStatusTitle:{fontSize:17,fontWeight:'800',color:'#16253B',marginBottom:4}, eligStatusDesc:{fontSize:13,color:'#5E6F8D',lineHeight:20}, eligItemTitle:{fontSize:15,fontWeight:'700',color:'#24344A',marginBottom:3}, eligItemDesc:{fontSize:13,color:'#6B778C',lineHeight:19},
  reqDocsHero:{backgroundColor:'#1D4ED8',borderRadius:26,padding:22,marginBottom:18,shadowColor:'#1D4ED8',shadowOpacity:0.25,shadowRadius:18,shadowOffset:{width:0,height:10},elevation:5}, reqDocsTrack:{height:8,borderRadius:999,overflow:'hidden',marginTop:14}, reqDocsTrackFill:{height:'100%',backgroundColor:'#FFFFFF',borderRadius:999}, reqDocsCounts:{flexDirection:'row',gap:10,marginTop:14}, reqDocsCountBox:{flex:1,backgroundColor:'rgba(255,255,255,0.14)',borderRadius:14,paddingVertical:10,paddingHorizontal:8,alignItems:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.18)'}, reqDocsCountValue:{color:'#FFFFFF',fontSize:20,fontWeight:'800'}, reqDocsCountLabel:{color:'#DBEAFE',fontSize:11,fontWeight:'600',marginTop:2},
  uploadPickCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,borderWidth:1,borderColor:'#E7EBF2',marginBottom:20,shadowColor:'#1A2B4C',shadowOpacity:0.05,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2}, uploadFormats:{flexDirection:'row',gap:8,marginBottom:16}, uploadFormatPill:{backgroundColor:'#EAF2FF',paddingHorizontal:12,paddingVertical:6,borderRadius:999,borderWidth:1,borderColor:'#D6E6FF'}, uploadFormatText:{fontSize:12,fontWeight:'800',color:'#1D4ED8'}, uploadBtn:{borderWidth:2,borderStyle:'dashed',borderColor:'#93B4F5',backgroundColor:'#F7FAFF',borderRadius:18,paddingVertical:24,alignItems:'center'}, uploadBtnIcon:{fontSize:28,fontWeight:'800',color:'#1D4ED8',marginBottom:6}, uploadBtnText:{fontSize:17,fontWeight:'800',color:'#1D4ED8'}, uploadBtnSub:{fontSize:13,color:'#6B778C',marginTop:4}, uploadErrorText:{color:'#DC2626',fontSize:13,marginTop:12,fontWeight:'600',lineHeight:19}, uploadEmptyCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:24,alignItems:'center',borderWidth:1,borderColor:'#E7EBF2'}, uploadEmptyIcon:{width:52,height:52,borderRadius:16,backgroundColor:'#F1F6FF',alignItems:'center',justifyContent:'center',marginBottom:12}, uploadEmptyIconText:{fontSize:24,color:'#1D4ED8',fontWeight:'700'}, uploadEmptyTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:6}, uploadEmptyDesc:{fontSize:13,color:'#6B778C',textAlign:'center',lineHeight:19}, uploadFileRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, uploadFileIcon:{width:46,height:46,borderRadius:14,backgroundColor:'#EAF2FF',alignItems:'center',justifyContent:'center'}, uploadFileIconText:{fontSize:12,fontWeight:'800',color:'#1D4ED8'}, uploadFileName:{fontSize:15,fontWeight:'700',color:'#24344A',lineHeight:21}, uploadFileMeta:{fontSize:12,color:'#6B778C',marginTop:4,fontWeight:'600'}, uploadRemoveBtn:{width:32,height:32,borderRadius:10,backgroundColor:'#FEE2E2',alignItems:'center',justifyContent:'center'}, uploadRemoveText:{fontSize:13,fontWeight:'800',color:'#DC2626'},
  reqRuleNum:{width:28,height:28,borderRadius:9,backgroundColor:'#EAF2FF',alignItems:'center',justifyContent:'center',marginTop:1}, reqRuleNumText:{fontSize:13,fontWeight:'800',color:'#1D4ED8'}, certCard:{backgroundColor:'#FFFFFF',borderRadius:24,padding:20,borderWidth:1,borderColor:'#F3E2CC',shadowColor:'#C2650A',shadowOpacity:0.05,shadowRadius:14,shadowOffset:{width:0,height:6},elevation:2}, certHeader:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:10}, certIcon:{width:34,height:34,borderRadius:11,backgroundColor:'#FFF3E4',alignItems:'center',justifyContent:'center'}, certIconText:{fontSize:17,fontWeight:'800',color:'#C2650A'}, certTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:6}, certBody:{fontSize:14,color:'#4A5A72',lineHeight:21}, verifCheckboxDone:{backgroundColor:'#059669',borderColor:'#059669'},
  reqDocRow:{flexDirection:'row',gap:12,paddingVertical:14,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, reqDocBadge:{width:30,height:30,borderRadius:10,backgroundColor:'#F1F5F9',alignItems:'center',justifyContent:'center',marginTop:1}, reqDocBadgeDone:{backgroundColor:'#DCFCE7'}, reqDocBadgeMissing:{backgroundColor:'#FEE2E2'}, reqDocBadgeText:{fontSize:15,fontWeight:'800',color:'#94A3B8'}, reqDocBadgeTextDone:{color:'#047857'}, reqDocBadgeTextMissing:{color:'#DC2626'}, reqDocTitle:{fontSize:15,fontWeight:'800',color:'#24344A',marginBottom:4}, reqDocDesc:{fontSize:13,color:'#6B778C',lineHeight:19}, reqDocActions:{flexDirection:'row',gap:8,marginTop:10}, reqDocAction:{paddingVertical:7,paddingHorizontal:12,borderRadius:10,borderWidth:1,borderColor:'#DCE5F0',backgroundColor:'#F8FAFD'}, reqDocActionText:{fontSize:12,fontWeight:'700',color:'#5E6F8D'}, reqDocActionDone:{backgroundColor:'#DCFCE7',borderColor:'#86EFAC'}, reqDocActionTextDone:{color:'#047857'}, reqDocActionMissing:{backgroundColor:'#FEE2E2',borderColor:'#FCA5A5'}, reqDocActionTextMissing:{color:'#DC2626'}, reqDocsEmpty:{fontSize:14,color:'#6B778C',textAlign:'center',paddingVertical:20},
  assessSectionHeader:{flexDirection:'row',alignItems:'center',gap:12}, assessSectionIcon:{width:42,height:42,borderRadius:13,alignItems:'center',justifyContent:'center'}, assessSectionIconText:{fontSize:19,fontWeight:'800'}, assessSectionTitle:{fontSize:17,fontWeight:'800',color:'#16253B',marginBottom:2}, assessSectionSub:{fontSize:12,color:'#6B778C'}, assessConfirmText:{fontSize:11,fontWeight:'800',color:'#8A94A6',marginLeft:6}, assessCountBox:{flex:1,backgroundColor:'#F8FAFC',borderRadius:14,paddingVertical:12,paddingHorizontal:8,alignItems:'center',borderWidth:1,borderColor:'#EEF2F7'}, assessCountValue:{fontSize:20,fontWeight:'800',color:'#142033'}, assessCountLabel:{fontSize:11,fontWeight:'600',color:'#6B778C',marginTop:3}, assessSummaryRow:{paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, assessSummaryMeta:{fontSize:12,color:'#6B778C',lineHeight:18,marginBottom:8}, assessPendingRow:{flexDirection:'row',gap:12,alignItems:'flex-start',paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#F2F5F9'},
  missTabs:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:14}, missTab:{paddingVertical:9,paddingHorizontal:12,borderRadius:12,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E2E8F0'}, missTabActive:{backgroundColor:'#FFF3E4',borderColor:'#C2650A'}, missTabText:{fontSize:12,fontWeight:'700',color:'#64748B'}, missTabTextActive:{color:'#C2650A'},
  missCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:12,shadowColor:'#1A2B4C',shadowOpacity:0.04,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1}, missTop:{flexDirection:'row',alignItems:'flex-start',gap:12}, missBadge:{width:42,height:42,borderRadius:13,backgroundColor:'#FFF3E4',alignItems:'center',justifyContent:'center'}, missBadgeText:{fontSize:11,fontWeight:'800',color:'#C2650A'}, missSource:{fontSize:11,fontWeight:'700',color:'#C2650A',textTransform:'uppercase',letterSpacing:0.6,marginBottom:3}, missTitle:{fontSize:15,fontWeight:'800',color:'#16253B',lineHeight:21}, missStep:{backgroundColor:'#F8FAFD',borderRadius:14,padding:12,borderWidth:1,borderColor:'#EDF2F8',marginTop:12}, missStepLabel:{fontSize:11,fontWeight:'800',color:'#1D4ED8',textTransform:'uppercase',letterSpacing:0.6,marginBottom:4}, missStepText:{fontSize:13,color:'#4A5A72',lineHeight:19}, missActions:{flexDirection:'row',gap:10,marginTop:12}, missDoneBtn:{flex:1,backgroundColor:'#ECFDF5',borderRadius:12,paddingVertical:10,alignItems:'center',borderWidth:1,borderColor:'#A7F3D0'}, missDoneBtnText:{fontSize:13,fontWeight:'800',color:'#047857'}, missOpenBtn:{flex:1,backgroundColor:'#F8FAFD',borderRadius:12,paddingVertical:10,alignItems:'center',borderWidth:1,borderColor:'#DCE5F0'}, missOpenBtnText:{fontSize:13,fontWeight:'800',color:'#1D4ED8'},
  prioStartBtn:{alignSelf:'flex-start',marginTop:10,paddingVertical:8,paddingHorizontal:14,borderRadius:10,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#FECACA'}, prioStartBtnText:{fontSize:12,fontWeight:'800',color:'#DC2626'}, prioTabHigh:{backgroundColor:'#FEF2F2',borderColor:'#FCA5A5'}, prioTabTextHigh:{color:'#DC2626'}, prioTabMedium:{backgroundColor:'#FFF3E4',borderColor:'#FCD34D'}, prioTabTextMedium:{color:'#C2650A'}, prioTabLow:{backgroundColor:'#EAF2FF',borderColor:'#93B4F5'}, prioTabTextLow:{color:'#1D4ED8'}, prioGroupTitle:{flexDirection:'row',alignItems:'center',gap:8}, prioGroupDot:{width:10,height:10,borderRadius:5},
  progTaskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, progTaskBadgeDone:{width:30,height:30,borderRadius:10,backgroundColor:'#DCFCE7',alignItems:'center',justifyContent:'center'}, progTaskBadgeTextDone:{fontSize:15,fontWeight:'800',color:'#047857'}, progTaskBadgeRemaining:{width:30,height:30,borderRadius:10,backgroundColor:'#FFF3E4',alignItems:'center',justifyContent:'center'}, progTaskBadgeTextRemaining:{fontSize:15,fontWeight:'800',color:'#C2650A'}, progTaskTitle:{fontSize:14,fontWeight:'700',color:'#24344A',lineHeight:20}, progTaskMeta:{fontSize:12,color:'#6B778C',marginTop:3,fontWeight:'600'}, progTaskBtn:{paddingVertical:7,paddingHorizontal:10,borderRadius:9,borderWidth:1,borderColor:'#DCE5F0',backgroundColor:'#F8FAFD'}, progTaskBtnText:{fontSize:12,fontWeight:'700',color:'#5E6F8D'}, progTaskBtnDone:{paddingVertical:7,paddingHorizontal:10,borderRadius:9,borderWidth:1,borderColor:'#A7F3D0',backgroundColor:'#ECFDF5'}, progTaskBtnTextDone:{fontSize:12,fontWeight:'800',color:'#047857'},
  saveStatusText:{fontSize:13,fontWeight:'600',lineHeight:19,marginBottom:12,paddingHorizontal:4}, saveStatusTextOk:{color:'#047857'}, saveStatusTextErr:{color:'#DC2626'}, savedTop:{flexDirection:'row',alignItems:'center',gap:12}, savedTypeBadge:{paddingHorizontal:10,paddingVertical:6,borderRadius:10,backgroundColor:'#F5F1FF',borderWidth:1,borderColor:'#DDD6FE'}, savedTypeText:{fontSize:10,fontWeight:'800',color:'#6D4CC2'}, savedTitle:{fontSize:16,fontWeight:'800',color:'#16253B',marginBottom:3}, savedMeta:{fontSize:12,color:'#6B778C',fontWeight:'600'}, savedCounts:{fontSize:13,color:'#4A5A72',fontWeight:'700',marginTop:12}, savedActions:{flexDirection:'row',gap:8,marginTop:12}, savedActionBtn:{flex:1,paddingVertical:9,borderRadius:10,alignItems:'center',backgroundColor:'#EAF2FF',borderWidth:1,borderColor:'#D6E6FF'}, savedActionBtnText:{fontSize:12,fontWeight:'800',color:'#1D4ED8'}, savedActionDanger:{paddingVertical:9,paddingHorizontal:12,borderRadius:10,alignItems:'center',backgroundColor:'#FEE2E2',borderWidth:1,borderColor:'#FECACA'}, savedActionDangerText:{fontSize:12,fontWeight:'800',color:'#DC2626'}, savedTaskList:{marginTop:14,paddingTop:12,borderTopWidth:1,borderTopColor:'#F2F5F9'}, savedSectionLabel:{fontSize:12,fontWeight:'800',textTransform:'uppercase',letterSpacing:0.6,marginBottom:8}, savedTaskRow:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, savedTaskBadgeDone:{width:26,height:26,borderRadius:8,backgroundColor:'#DCFCE7',alignItems:'center',justifyContent:'center'}, savedTaskBadgeTextDone:{fontSize:13,fontWeight:'800',color:'#047857'}, savedTaskBadgePending:{width:26,height:26,borderRadius:8,backgroundColor:'#FFF3E4',alignItems:'center',justifyContent:'center'}, savedTaskBadgeTextPending:{fontSize:13,fontWeight:'800',color:'#C2650A'}, savedTaskText:{fontSize:13,fontWeight:'700',color:'#24344A',lineHeight:18}, savedTaskMeta:{fontSize:11,color:'#6B778C',marginTop:2,fontWeight:'600'},
  guideRail:{gap:10,paddingBottom:6}, guideRailItem:{width:124,backgroundColor:'#FFFFFF',borderRadius:18,padding:12,borderWidth:1,borderColor:'#E6EBF2',alignItems:'center'}, guideRailIcon:{width:40,height:40,borderRadius:13,alignItems:'center',justifyContent:'center',marginBottom:8}, guideRailIconText:{fontSize:19,fontWeight:'800'}, guideRailNum:{fontSize:10,fontWeight:'800',color:'#7A879A',textTransform:'uppercase',letterSpacing:0.6,marginBottom:3}, guideRailTitle:{fontSize:12,fontWeight:'800',color:'#24344A',textAlign:'center',lineHeight:17,minHeight:34},
  guideStepIcon:{width:52,height:52,borderRadius:16,alignItems:'center',justifyContent:'center'}, guideStepIconText:{fontSize:24,fontWeight:'800'}, guideStepLabel:{fontSize:11,fontWeight:'800',textTransform:'uppercase',letterSpacing:0.8,marginBottom:3}, guideStepTitle:{fontSize:21,fontWeight:'800',color:'#142033',marginBottom:4}, guideStepShort:{fontSize:13,color:'#5F6C80',lineHeight:19},
  guideNavRow:{flexDirection:'row',gap:10,marginTop:16}, guideNavBtn:{flex:1,paddingVertical:12,borderRadius:12,alignItems:'center',borderWidth:1,borderColor:'#DCE5F0',backgroundColor:'#F8FAFD'}, guideNavBtnDisabled:{opacity:0.5}, guideNavBtnText:{fontSize:13,fontWeight:'800',color:'#1D4ED8'}, guideNavBtnTextDisabled:{color:'#8A94A6'},
  guideOverviewRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, guideOverviewIcon:{width:36,height:36,borderRadius:11,alignItems:'center',justifyContent:'center'}, guideOverviewIconText:{fontSize:17,fontWeight:'800'},
  notifBanner:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#F6D7B0',marginBottom:20,shadowColor:'#C2650A',shadowOpacity:0.06,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1}, notifBannerClear:{borderColor:'#BBF7D0',backgroundColor:'#F0FDF4'}, notifBannerTop:{flexDirection:'row',alignItems:'flex-start',gap:12}, notifBannerIcon:{width:40,height:40,borderRadius:12,alignItems:'center',justifyContent:'center'}, notifBannerIconText:{fontSize:19,fontWeight:'800'}, notifBannerTitle:{fontSize:15,fontWeight:'800',color:'#16253B',marginBottom:4}, notifBannerMsg:{fontSize:13,color:'#5E6F8D',lineHeight:19}, notifBannerActions:{flexDirection:'row',gap:10,marginTop:12}, notifBannerBtn:{paddingVertical:8,paddingHorizontal:12,borderRadius:10,backgroundColor:'#FFF3E4',borderWidth:1,borderColor:'#FCD34D'}, notifBannerBtnText:{fontSize:12,fontWeight:'800',color:'#C2650A'}, notifBannerDismiss:{paddingVertical:8,paddingHorizontal:12,borderRadius:10,backgroundColor:'#F8FAFD',borderWidth:1,borderColor:'#DCE5F0'}, notifBannerDismissText:{fontSize:12,fontWeight:'700',color:'#64748B'},
  headerRight:{flexDirection:'row',alignItems:'center',gap:8}, headerSearchBtn:{width:38,height:38,borderRadius:12,backgroundColor:'#EAF2FF',borderWidth:1,borderColor:'#D6E6FF',alignItems:'center',justifyContent:'center'}, headerSearchIcon:{fontSize:24,fontWeight:'800',color:'#1D4ED8',lineHeight:26}, headerSettingsIcon:{fontSize:19,fontWeight:'800',color:'#1D4ED8'},
  dashTitle:{color:'#FFFFFF',fontSize:28,fontWeight:'800',marginBottom:8,letterSpacing:-0.5},
  settingRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14,borderBottomWidth:1,borderBottomColor:'#F2F5F9'}, settingTitle:{fontSize:15,fontWeight:'800',color:'#16253B',marginBottom:3}, settingDesc:{fontSize:12,color:'#6B778C',lineHeight:18}, settingSwitch:{width:46,height:27,borderRadius:14,backgroundColor:'#CBD5E1',padding:3,justifyContent:'center'}, settingSwitchOn:{backgroundColor:'#1D4ED8'}, settingSwitchThumb:{width:21,height:21,borderRadius:11,backgroundColor:'#FFFFFF'}, settingSwitchThumbOn:{alignSelf:'flex-end'}, settingActionRow:{gap:10,marginTop:12}, settingDangerBtn:{backgroundColor:'#FEF2F2',borderWidth:1,borderColor:'#FECACA',borderRadius:12,paddingVertical:12,alignItems:'center'}, settingDangerBtnText:{fontSize:13,fontWeight:'800',color:'#DC2626'},
  searchResultCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:12,flexDirection:'row',alignItems:'center',gap:14,shadowColor:'#1A2B4C',shadowOpacity:0.04,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1}, searchResultIcon:{width:46,height:46,borderRadius:14,alignItems:'center',justifyContent:'center'}, searchResultIconText:{fontSize:20,fontWeight:'800'}, searchResultTag:{fontSize:10,fontWeight:'800',letterSpacing:0.7,marginBottom:3}, searchResultTitle:{fontSize:15,fontWeight:'800',color:'#16253B',marginBottom:3}, searchResultSub:{fontSize:12,color:'#6B778C',lineHeight:18}, notifBell:{width:38,height:38,borderRadius:12,backgroundColor:'#FFF3E4',borderWidth:1,borderColor:'#FCD34D',alignItems:'center',justifyContent:'center'}, notifBellIcon:{fontSize:18,fontWeight:'800',color:'#C2650A'}, notifBellCount:{position:'absolute',top:-5,right:-5,minWidth:18,height:18,borderRadius:9,backgroundColor:'#DC2626',alignItems:'center',justifyContent:'center',paddingHorizontal:4}, notifBellCountText:{color:'#FFFFFF',fontSize:10,fontWeight:'800'},
  notifCard:{backgroundColor:'#FFFFFF',borderRadius:20,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:12,shadowColor:'#1A2B4C',shadowOpacity:0.04,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1}, notifCardTop:{flexDirection:'row',alignItems:'center',gap:12}, notifCardIcon:{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center'}, notifCardIconText:{fontSize:20,fontWeight:'800'}, notifCardTag:{fontSize:10,fontWeight:'800',letterSpacing:0.7,marginBottom:3}, notifCardTitle:{fontSize:15,fontWeight:'800',color:'#16253B',lineHeight:20}, notifCardMsg:{fontSize:13,color:'#4A5A72',lineHeight:20,marginTop:12}, notifCardActions:{flexDirection:'row',gap:10,marginTop:14}, notifActionBtn:{flex:1,paddingVertical:10,borderRadius:10,alignItems:'center',borderWidth:1,backgroundColor:'#F8FAFD'}, notifActionBtnText:{fontSize:12,fontWeight:'800'}, notifDismissBtn:{paddingVertical:10,paddingHorizontal:14,borderRadius:10,alignItems:'center',backgroundColor:'#FEE2E2',borderWidth:1,borderColor:'#FECACA'}, notifDismissBtnText:{fontSize:12,fontWeight:'800',color:'#DC2626'},
  faqCard:{backgroundColor:'#FFFFFF',borderRadius:18,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:10}, faqHeader:{flexDirection:'row',alignItems:'center',gap:12}, faqCategory:{fontSize:10,fontWeight:'800',color:'#047857',letterSpacing:0.7,marginBottom:3}, faqQuestion:{fontSize:15,fontWeight:'800',color:'#16253B',lineHeight:20}, faqToggle:{fontSize:22,fontWeight:'700',color:'#1D4ED8',paddingHorizontal:4}, faqAnswer:{fontSize:13,color:'#4A5A72',lineHeight:20,marginTop:12,paddingTop:12,borderTopWidth:1,borderTopColor:'#F2F5F9'},
  faqSupportIntro:{fontSize:14,color:'#4A5A72',lineHeight:21,marginBottom:12}, faqSupportInfo:{backgroundColor:'#F8FAFD',borderRadius:14,paddingHorizontal:14,borderWidth:1,borderColor:'#EDF2F8',marginBottom:12}, faqMessageInput:{minHeight:100}, faqSupportActions:{gap:10,marginTop:4},
  profileEditBtn:{marginTop:16,paddingVertical:10,paddingHorizontal:20,borderRadius:12,backgroundColor:'#EAF2FF',borderWidth:1,borderColor:'#D6E6FF'}, profileEditBtnText:{fontSize:13,fontWeight:'800',color:'#1D4ED8'},
  faqRequestCard:{backgroundColor:'#FFFFFF',borderRadius:18,padding:16,borderWidth:1,borderColor:'#E7EBF2',marginBottom:10}, faqRequestMsg:{fontSize:13,color:'#4A5A72',lineHeight:19,marginTop:8,marginBottom:8},
  footer:{textAlign:'center',color:'#7B8798',fontSize:12,marginTop:20,fontWeight:'500'},
});
