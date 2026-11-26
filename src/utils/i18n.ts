import type { SupportedLanguage } from '../types';

export interface Translations {
  welcome: {
    badge: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    languageLabel: string;
    continueBtn: string;
    nameRequired: string;
  };
  nav: {
    home: string;
    talk: string;
    legal: string;
    documents: string;
    finance: string;
    actions: string;
    homeShort: string;
    talkShort: string;
    legalShort: string;
    documentsShort: string;
    financeShort: string;
    languageLabel: string;
    sidebarNote: string;
    topTagline: string;
    footerLeft: string;
    footerRight: string;
    greetingPrefix: string;
    changeProfile: string;
  };
  home: {
    tagline: string;
    heroTitle: string;
    heroSubtitle: string;
    micIdleLabel: string;
    openVoiceBtn: string;
    startersTitle: string;
    starters: [string, string, string];
    otherToolsTitle: string;
    otherToolsSub: string;
    legalDesc: string;
    docsDesc: string;
    financeDesc: string;
    actionsDesc: string;
    privacyNote: string;
  };
  voice: {
    title: string;
    subtitle: string;
    voiceReplyOn: string;
    voiceReplyOff: string;
    stopAudio: string;
    tabLive: string;
    tabRecord: string;
    tabText: string;
    liveIdle: string;
    liveStarting: string;
    liveListening: string;
    liveThinking: string;
    liveSpeaking: string;
    livePaused: string;
    btnInterrupt: string;
    btnPause: string;
    btnResume: string;
    btnStop: string;
    readyTitle: string;
    readySubtitle: string;
    thinking: string;
    tryAgain: string;
    listen: string;
    stop: string;
    you: string;
    aiGuide: string;
    textLabel: string;
    textPlaceholder: string;
    sendTextBtn: string;
    quickTopicsTitle: string;
    quickTopics: [string, string, string, string];
    startNewTopic: string;
    textModeTitle: string;
    textModeSubtitle: string;
  };
  modules: {
    legalTitle: string;
    legalSubtitle: string;
    docsTitle: string;
    docsSubtitle: string;
    docsChooseFile: string;
    docsSampleBtn: string;
    financeTitle: string;
    financeSubtitle: string;
    actionsTitle: string;
    actionsSubtitle: string;
    newDraftBtn: string;
  };
}

const EN: Translations = {
  welcome: {
    badge: 'Your Voice · Your Rights · Your Power',
    title: 'Welcome to TalkTantra',
    subtitle: 'Enter your name and choose your preferred language to begin.',
    nameLabel: 'Your Name',
    namePlaceholder: 'e.g., Ramesh Kumar',
    languageLabel: 'Select Language',
    continueBtn: 'Continue',
    nameRequired: 'Please enter your name to continue.',
  },
  nav: {
    home: 'Home',
    talk: 'Talk to AI',
    legal: 'Legal Assistance',
    documents: 'Document Analysis',
    finance: 'Financial Assistant',
    actions: 'My Actions',
    homeShort: 'Home',
    talkShort: 'Talk',
    legalShort: 'Legal',
    documentsShort: 'Docs',
    financeShort: 'Finance',
    languageLabel: 'Voice & Reply Language',
    sidebarNote: 'Independent AI citizen guide. Verify official details before formal submission.',
    topTagline: 'Independent AI Citizen Assistance · No data filed without your approval',
    footerLeft: 'TalkTantra — Your Voice. Your Rights. Your Power.',
    footerRight: 'Independent AI Citizen Assistance · For informational guidance only',
    greetingPrefix: 'Welcome,',
    changeProfile: 'Switch Name / Language',
  },
  home: {
    tagline: 'Your Voice · Your Rights · Your Power',
    heroTitle: 'Speak naturally. Get clear answers without typing.',
    heroSubtitle:
      'Tap the microphone and explain your government, legal, document, or loan problem in everyday speech. TalkTantra listens and guides you step by step.',
    micIdleLabel: 'Tap Microphone & Speak Your Problem',
    openVoiceBtn: 'Open Full Voice Conversation',
    startersTitle: 'Or tap a common question to hear an immediate voice answer:',
    starters: [
      'Police refused to register my complaint — what are my rights?',
      'Explain my pension rejection notice in simple words',
      'I am offered a ₹2,00,000 loan at 18% interest — is it safe?',
    ],
    otherToolsTitle: 'Other Citizen Tools',
    otherToolsSub: 'Specialized helpers alongside voice',
    legalDesc: 'FIR rights, pension delays, complaint drafts',
    docsDesc: 'Scan PDFs/photos, spot missing fields',
    financeDesc: 'Loan EMI, interest & affordability check',
    actionsDesc: 'Review & approve drafts before filing',
    privacyNote:
      'Independent AI guide, not a government portal. Documents stay in memory only and nothing is submitted without your explicit approval.',
  },
  voice: {
    title: 'Talk to TalkTantra',
    subtitle: 'Speak live, record & edit, or type — all modes share the same conversation.',
    voiceReplyOn: 'Voice Reply: On',
    voiceReplyOff: 'Voice Reply: Off',
    stopAudio: 'Stop Audio',
    tabLive: 'Live Voice',
    tabRecord: 'Record & Ask',
    tabText: 'Text Chat',
    liveIdle: 'Tap to Start Turn-Based Live Voice',
    liveStarting: 'Requesting microphone access...',
    liveListening: 'Listening — speak your question, then pause',
    liveThinking: 'Thinking — preparing your answer...',
    liveSpeaking: 'Speaking — tap Interrupt to ask next',
    livePaused: 'Live Voice paused — tap Resume to continue',
    btnInterrupt: 'Interrupt & Speak',
    btnPause: 'Pause',
    btnResume: 'Resume',
    btnStop: 'Stop',
    readyTitle: 'Ready to listen to your question.',
    readySubtitle:
      'Use Live Voice, Record & Ask, or Text Chat — TalkTantra will reply in simple, clear language.',
    thinking: 'Preparing clear guidance...',
    tryAgain: 'Try Again',
    listen: 'Listen',
    stop: 'Stop',
    you: 'You',
    aiGuide: 'TalkTantra AI Guide',
    textLabel: 'Type Instead (Text Chat)',
    textPlaceholder: 'Prefer typing? Write your question here...',
    sendTextBtn: 'Send Text Question',
    quickTopicsTitle: 'Quick Topics',
    quickTopics: [
      'The local police station refused to file my complaint. What can I do?',
      'My senior citizen pension stopped without notice. How do I check?',
      'Explain what documents I need for an RTI application.',
      'Is it safe to take a loan where 45% of my salary goes to EMI?',
    ],
    startNewTopic: 'Start New Topic',
    textModeTitle: 'Text Chat Mode Active',
    textModeSubtitle:
      'Type your question in the box on the right or pick a Quick Topic — your full conversation history stays synced if you switch back to voice.',
  },
  modules: {
    legalTitle: 'Legal & Grievance Assistant',
    legalSubtitle:
      'Describe your issue by voice or text. We provide verified official procedures and prepare a ready-to-review complaint draft.',
    docsTitle: 'Document Intelligence',
    docsSubtitle:
      'Upload a PDF or photo of any government letter, contract, or form to get a simple summary, term explanations, and mistake checks.',
    docsChooseFile: 'Choose File from Device',
    docsSampleBtn: 'Try Sample Pension Notice',
    financeTitle: 'Financial & Loan Safety Assistant',
    financeSubtitle:
      'Enter your monthly income, living expenses, and loan offer details to check real EMI, total interest, and affordability before you sign.',
    actionsTitle: 'Action Assistant & My Actions',
    actionsSubtitle:
      'Review, edit, and explicitly approve generated drafts before downloading or filing them with an authority.',
    newDraftBtn: 'New Blank Draft',
  },
};

const HI: Translations = {
  welcome: {
    badge: 'आपकी आवाज़ · आपके अधिकार · आपकी शक्ति',
    title: 'TalkTantra में आपका स्वागत है',
    subtitle: 'शुरू करने के लिए अपना नाम लिखें और अपनी भाषा चुनें।',
    nameLabel: 'आपका नाम',
    namePlaceholder: 'उदा., रमेश कुमार',
    languageLabel: 'भाषा चुनें',
    continueBtn: 'आगे बढ़ें',
    nameRequired: 'कृपया आगे बढ़ने के लिए अपना नाम लिखें।',
  },
  nav: {
    home: 'होम',
    talk: 'AI से बात करें',
    legal: 'कानूनी सहायता',
    documents: 'दस्तावेज़ जाँच',
    finance: 'वित्तीय सहायक',
    actions: 'मेरे ड्राफ्ट',
    homeShort: 'होम',
    talkShort: 'बात करें',
    legalShort: 'कानून',
    documentsShort: 'दस्तावेज़',
    financeShort: 'वित्त',
    languageLabel: 'आवाज़ और उत्तर की भाषा',
    sidebarNote: 'स्वतंत्र AI नागरिक मार्गदर्शक। आवेदन से पहले आधिकारिक जानकारी जांच लें।',
    topTagline: 'स्वतंत्र AI नागरिक सहायता · आपकी अनुमति के बिना कुछ भी जमा नहीं होता',
    footerLeft: 'TalkTantra — आपकी आवाज़। आपके अधिकार। आपकी शक्ति।',
    footerRight: 'स्वतंत्र AI नागरिक सहायता · केवल मार्गदर्शन हेतु',
    greetingPrefix: 'नमस्ते,',
    changeProfile: 'नाम / भाषा बदलें',
  },
  home: {
    tagline: 'आपकी आवाज़ · आपके अधिकार · आपकी शक्ति',
    heroTitle: 'सामान्य रूप से बोलें। बिना टाइप किए स्पष्ट उत्तर पाएं।',
    heroSubtitle:
      'माइक दबाएं और अपनी सरकारी, कानूनी, दस्तावेज़ या लोन से जुड़ी समस्या बोलकर बताएं। TalkTantra सुनकर सरल कदम बताएगा।',
    micIdleLabel: 'माइक दबाएं और अपनी समस्या बोलें',
    openVoiceBtn: 'पूरी वॉइस बातचीत खोलें',
    startersTitle: 'या तुरंत उत्तर सुनने के लिए किसी सामान्य सवाल पर टैप करें:',
    starters: [
      'पुलिस ने मेरी शिकायत दर्ज करने से मना कर दिया — मेरे क्या अधिकार हैं?',
      'मेरे पेंशन अस्वीकृति नोटिस को आसान शब्दों में समझाएं',
      'मुझे 18% ब्याज पर ₹2,00,000 का लोन मिल रहा है — क्या यह सुरक्षित है?',
    ],
    otherToolsTitle: 'अन्य नागरिक सुविधाएं',
    otherToolsSub: 'वॉइस के साथ विशेष सहायक टूल',
    legalDesc: 'FIR अधिकार, पेंशन देरी, शिकायत ड्राफ्ट',
    docsDesc: 'PDF/फ़ोटो स्कैन करें, छूटी जानकारी पहचानें',
    financeDesc: 'लोन EMI, ब्याज और सुरक्षित बजट जाँच',
    actionsDesc: 'जमा करने से पहले ड्राफ्ट जाँचें व मंज़ूरी दें',
    privacyNote:
      'यह एक स्वतंत्र AI गाइड है, सरकारी पोर्टल नहीं। दस्तावेज़ केवल मेमोरी में जाँचे जाते हैं और आपकी मंज़ूरी के बिना कुछ जमा नहीं होता।',
  },
  voice: {
    title: 'TalkTantra से बात करें',
    subtitle: 'लाइव बोलें, रिकॉर्ड करके सुधारें या टाइप करें — सभी में बातचीत का संदर्भ सुरक्षित रहता है।',
    voiceReplyOn: 'वॉइस उत्तर: चालू',
    voiceReplyOff: 'वॉइस उत्तर: बंद',
    stopAudio: 'ऑडियो रोकें',
    tabLive: 'लाइव वॉइस',
    tabRecord: 'रिकॉर्ड व पूछें',
    tabText: 'टेक्स्ट चैट',
    liveIdle: 'लाइव वॉइस शुरू करने के लिए टैप करें',
    liveStarting: 'माइक की अनुमति ली जा रही है...',
    liveListening: 'सुन रहे हैं — अपना सवाल बोलें, फिर रुकें',
    liveThinking: 'सोच रहे हैं — उत्तर तैयार हो रहा है...',
    liveSpeaking: 'बोल रहे हैं — अगला सवाल पूछने के लिए रोकें दबाएं',
    livePaused: 'लाइव वॉइस रुका हुआ है — जारी रखने के लिए फिर शुरू करें',
    btnInterrupt: 'रोकें व बोलें',
    btnPause: 'रोकें',
    btnResume: 'जारी रखें',
    btnStop: 'बंद करें',
    readyTitle: 'आपका सवाल सुनने के लिए तैयार हैं।',
    readySubtitle: 'लाइव वॉइस, रिकॉर्ड व पूछें या टेक्स्ट चैट चुनें — TalkTantra आसान भाषा में जवाब देगा।',
    thinking: 'सरल मार्गदर्शन तैयार हो रहा है...',
    tryAgain: 'फिर कोशिश करें',
    listen: 'सुनें',
    stop: 'रोकें',
    you: 'आप',
    aiGuide: 'TalkTantra AI गाइड',
    textLabel: 'टाइप करके पूछें (टेक्स्ट चैट)',
    textPlaceholder: 'लिखना पसंद करते हैं? अपना सवाल यहाँ लिखें...',
    sendTextBtn: 'सवाल भेजें',
    quickTopicsTitle: 'त्वरित विषय',
    quickTopics: [
      'स्थानीय पुलिस थाने ने मेरी शिकायत दर्ज करने से मना कर दिया। मैं क्या करूँ?',
      'मेरी वरिष्ठ नागरिक पेंशन बिना सूचना के बंद हो गई। कैसे जांचूँ?',
      'RTI आवेदन के लिए किन दस्तावेज़ों की ज़रूरत होती है?',
      'क्या ऐसा लोन लेना सुरक्षित है जिसमें मेरी सैलरी का 45% EMI में जाए?',
    ],
    startNewTopic: 'नया विषय शुरू करें',
    textModeTitle: 'टेक्स्ट चैट मोड चालू है',
    textModeSubtitle: 'दाईं ओर अपना सवाल लिखें या त्वरित विषय चुनें — आपकी पूरी बातचीत सुरक्षित रहेगी।',
  },
  modules: {
    legalTitle: 'कानूनी और शिकायत सहायक',
    legalSubtitle: 'अपनी समस्या बोलकर या लिखकर बताएं। हम सही प्रक्रिया बताएंगे और शिकायत का ड्राफ्ट तैयार करेंगे।',
    docsTitle: 'दस्तावेज़ विश्लेषण',
    docsSubtitle: 'किसी भी सरकारी पत्र, अनुबंध या फॉर्म का PDF या फ़ोटो अपलोड करें और सरल सारांश व गलतियाँ जानें।',
    docsChooseFile: 'फ़ाइल चुनें',
    docsSampleBtn: 'नमूना पेंशन नोटिस जाँचें',
    financeTitle: 'वित्तीय और लोन सुरक्षा सहायक',
    financeSubtitle: 'अपनी मासिक आय, खर्च और लोन विवरण दर्ज करके सही EMI, कुल ब्याज और सुरक्षा जाँचें।',
    actionsTitle: 'मेरे ड्राफ्ट और कार्रवाइयाँ',
    actionsSubtitle: 'डाउनलोड या जमा करने से पहले तैयार ड्राफ्ट की समीक्षा, संपादन और मंज़ूरी करें।',
    newDraftBtn: 'नया खाली ड्राफ्ट',
  },
};

const TA: Translations = {
  welcome: {
    badge: 'உங்கள் குரல் · உங்கள் உரிமை · உங்கள் சக்தி',
    title: 'TalkTantra-க்கு வரவேற்கிறோம்',
    subtitle: 'தொடங்க உங்கள் பெயரை உள்ளிட்டு விருப்ப மொழியைத் தேர்ந்தெடுக்கவும்.',
    nameLabel: 'உங்கள் பெயர்',
    namePlaceholder: 'உதா., கார்த்திக்',
    languageLabel: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    continueBtn: 'தொடரவும்',
    nameRequired: 'தொடர உங்கள் பெயரை உள்ளிடவும்.',
  },
  nav: {
    home: 'முகப்பு',
    talk: 'AI-யுடன் பேசவும்',
    legal: 'சட்ட உதவி',
    documents: 'ஆவண ஆய்வு',
    finance: 'நிதி உதவியாளர்',
    actions: 'என் வரைவுகள்',
    homeShort: 'முகப்பு',
    talkShort: 'பேசு',
    legalShort: 'சட்டம்',
    documentsShort: 'ஆவணம்',
    financeShort: 'நிதி',
    languageLabel: 'குரல் மற்றும் பதில் மொழி',
    sidebarNote: 'சுயாதீன AI குடிமக்கள் வழிகாட்டி. சமர்ப்பிக்கும் முன் அதிகாரப்பூர்வ விவரங்களை சரிபார்க்கவும்.',
    topTagline: 'சுயாதீன AI குடிமக்கள் உதவி · உங்கள் அனுமதியின்றி எதுவும் சமர்ப்பிக்கப்படாது',
    footerLeft: 'TalkTantra — உங்கள் குரல். உங்கள் உரிமை. உங்கள் சக்தி.',
    footerRight: 'சுயாதீன AI குடிமக்கள் உதவி · வழிகாட்டுதலுக்காக மட்டும்',
    greetingPrefix: 'வணக்கம்,',
    changeProfile: 'பெயர் / மொழி மாற்று',
  },
  home: {
    tagline: 'உங்கள் குரல் · உங்கள் உரிமை · உங்கள் சக்தி',
    heroTitle: 'இயல்பாகப் பேசுங்கள். தட்டச்சு செய்யாமல் தெளிவான பதில் பெறுங்கள்.',
    heroSubtitle:
      'மைக்ரோஃபோனைத் தட்டி உங்கள் அரசு, சட்டம், ஆவணம் அல்லது கடன் பிரச்சனையைச் சொல்லுங்கள். TalkTantra எளிய வழியில் வழிகாட்டும்.',
    micIdleLabel: 'மைக்கைத் தட்டி உங்கள் பிரச்சனையைப் பேசுங்கள்',
    openVoiceBtn: 'முழு குரல் உரையாடலைத் திற',
    startersTitle: 'அல்லது உடனடி பதிலுக்கு பொதுவான கேள்வியைத் தட்டவும்:',
    starters: [
      'காவல்துறை என் புகாரை ஏற்க மறுத்தது — என் உரிமைகள் என்ன?',
      'என் ஓய்வூதிய நிராகரிப்பு அறிவிப்பை எளிதாக விளக்கவும்',
      '18% வட்டியில் ₹2,00,000 கடன் கிடைக்கிறது — இது பாதுகாப்பானதா?',
    ],
    otherToolsTitle: 'மற்ற குடிமக்கள் கருவிகள்',
    otherToolsSub: 'குரலுடன் சிறப்பு உதவி கருவிகள்',
    legalDesc: 'FIR உரிமைகள், ஓய்வூதிய தாமதம், புகார் வரைவுகள்',
    docsDesc: 'PDF/படங்களை ஆய்வு செய்து குறைகளைக் கண்டறியவும்',
    financeDesc: 'கடன் EMI, வட்டி மற்றும் பாதுகாப்பு சோதனை',
    actionsDesc: 'சமர்ப்பிக்கும் முன் வரைவுகளை சரிபார்க்கவும்',
    privacyNote:
      'இது சுயாதீன AI வழிகாட்டி, அரசு தளம் அல்ல. ஆவணங்கள் நினைவகத்தில் மட்டுமே ஆய்வு செய்யப்படும்.',
  },
  voice: {
    title: 'TalkTantra-யுடன் பேசுங்கள்',
    subtitle: 'நேரலையில் பேசவும், பதிவு செய்து திருத்தவும் அல்லது தட்டச்சு செய்யவும் — ஒரே உரையாடல் தொடரும்.',
    voiceReplyOn: 'குரல் பதில்: ஆன்',
    voiceReplyOff: 'குரல் பதில்: ஆஃப்',
    stopAudio: 'ஒலியை நிறுத்து',
    tabLive: 'நேரலை குரல்',
    tabRecord: 'பதிவு & கேள்',
    tabText: 'எழுத்து அரட்டை',
    liveIdle: 'நேரலை குரலைத் தொடங்க தட்டவும்',
    liveStarting: 'மைக்ரோஃபோன் அனுமதி கோருகிறது...',
    liveListening: 'கேட்கிறது — உங்கள் கேள்வியைப் பேசி நிறுத்துங்கள்',
    liveThinking: 'சிந்திக்கிறது — பதில் தயாராகிறது...',
    liveSpeaking: 'பேசுகிறது — அடுத்த கேள்விக்கு குறுக்கிடவும்',
    livePaused: 'நேரலை குரல் இடைநிறுத்தப்பட்டது — தொடரவும்',
    btnInterrupt: 'குறுக்கிட்டு பேசு',
    btnPause: 'இடைநிறுத்து',
    btnResume: 'தொடர்',
    btnStop: 'நிறுத்து',
    readyTitle: 'உங்கள் கேள்வியைக் கேட்கத் தயாராக உள்ளது.',
    readySubtitle: 'நேரலை குரல், பதிவு & கேள் அல்லது எழுத்து அரட்டையைப் பயன்படுத்தவும்.',
    thinking: 'தெளிவான வழிகாட்டுதல் தயாராகிறது...',
    tryAgain: 'மீண்டும் முயற்சி',
    listen: 'கேள்',
    stop: 'நிறுத்து',
    you: 'நீங்கள்',
    aiGuide: 'TalkTantra AI வழிகாட்டி',
    textLabel: 'தட்டச்சு செய்யவும் (எழுத்து அரட்டை)',
    textPlaceholder: 'உங்கள் கேள்வியை இங்கே எழுதுங்கள்...',
    sendTextBtn: 'கேள்வியை அனுப்பு',
    quickTopicsTitle: 'விரைவு தலைப்புகள்',
    quickTopics: [
      'உள்ளூர் காவல் நிலையம் என் புகாரை ஏற்க மறுத்தது. நான் என்ன செய்யலாம்?',
      'என் மூத்த குடிமக்கள் ஓய்வூதியம் அறிவிப்பின்றி நின்றது. எப்படி சரிபார்ப்பது?',
      'RTI விண்ணப்பத்திற்கு என்ன ஆவணங்கள் தேவை?',
      'சம்பளத்தின் 45% EMI-க்கு செல்லும் கடன் பாதுகாப்பானதா?',
    ],
    startNewTopic: 'புதிய தலைப்பைத் தொடங்கு',
    textModeTitle: 'எழுத்து அரட்டை செயல்பாட்டில் உள்ளது',
    textModeSubtitle: 'வலதுபுறம் கேள்வியை எழுதுங்கள் அல்லது விரைவு தலைப்பைத் தேர்ந்தெடுக்கவும்.',
  },
  modules: {
    legalTitle: 'சட்ட மற்றும் புகார் உதவியாளர்',
    legalSubtitle: 'குரல் அல்லது எழுத்து மூலம் உங்கள் பிரச்சனையை விளக்குங்கள்.',
    docsTitle: 'ஆவண பகுப்பாய்வு',
    docsSubtitle: 'அரசு கடிதம் அல்லது படிவத்தின் PDF/படத்தை பதிவேற்றி எளிய விளக்கம் பெறுங்கள்.',
    docsChooseFile: 'கோப்பைத் தேர்ந்தெடுக்கவும்',
    docsSampleBtn: 'மாதிரி அறிவிப்பைச் சோதி',
    financeTitle: 'நிதி & கடன் பாதுகாப்பு உதவியாளர்',
    financeSubtitle: 'உங்கள் வருமானம் மற்றும் கடன் விவரங்களை உள்ளிட்டு EMI மற்றும் பாதுகாப்பை சரிபார்க்கவும்.',
    actionsTitle: 'என் செயல்பாடுகள் & வரைவுகள்',
    actionsSubtitle: 'பதிவிறக்கம் அல்லது சமர்ப்பிக்கும் முன் வரைவுகளை மதிப்பாய்வு செய்து ஒப்புதல் அளிக்கவும்.',
    newDraftBtn: 'புதிய வரைவு',
  },
};

const TE: Translations = {
  welcome: {
    badge: 'మీ గొంతు · మీ హక్కులు · మీ శక్తి',
    title: 'TalkTantra కు స్వాగతం',
    subtitle: 'ప్రారంభించడానికి మీ పేరు రాసి మీ భాషను ఎంచుకోండి.',
    nameLabel: 'మీ పేరు',
    namePlaceholder: 'ఉదా., రవి కుమార్',
    languageLabel: 'భాషను ఎంచుకోండి',
    continueBtn: 'కొనసాగండి',
    nameRequired: 'కొనసాగడానికి దయచేసి మీ పేరు నమోదు చేయండి.',
  },
  nav: {
    home: 'హోమ్',
    talk: 'AI తో మాట్లాడండి',
    legal: 'చట్టపరమైన సహాయం',
    documents: 'పత్రాల విశ్లేషణ',
    finance: 'ఆర్థిక సహాయకుడు',
    actions: 'నా డ్రాఫ్ట్‌లు',
    homeShort: 'హోమ్',
    talkShort: 'మాట్లాడు',
    legalShort: 'చట్టం',
    documentsShort: 'పత్రాలు',
    financeShort: 'ఆర్థికం',
    languageLabel: 'వాయిస్ & సమాధాన భాష',
    sidebarNote: 'స్వతంత్ర AI పౌర మార్గదర్శి. సమర్పించే ముందు అధికారిక వివరాలను తనిఖీ చేయండి.',
    topTagline: 'స్వతంత్ర AI పౌర సహాయం · మీ అనుమతి లేకుండా ఏదీ సమర్పించబడదు',
    footerLeft: 'TalkTantra — మీ గొంతు. మీ హక్కులు. మీ శక్తి.',
    footerRight: 'స్వతంత్ర AI పౌర సహాయం · సమాచారం కోసం మాత్రమే',
    greetingPrefix: 'నమస్కారం,',
    changeProfile: 'పేరు / భాష మార్చండి',
  },
  home: {
    tagline: 'మీ గొంతు · మీ హక్కులు · మీ శక్తి',
    heroTitle: 'సహజంగా మాట్లాడండి. టైప్ చేయకుండానే స్పష్టమైన సమాధానాలు పొందండి.',
    heroSubtitle:
      'మైక్రోఫోన్ నొక్కి మీ ప్రభుత్వ, చట్టపరమైన, పత్రం లేదా రుణ సమస్యను చెప్పండి. TalkTantra సులభంగా మార్గనిర్దేశం చేస్తుంది.',
    micIdleLabel: 'మైక్ నొక్కి మీ సమస్యను చెప్పండి',
    openVoiceBtn: 'పూర్తి వాయిస్ సంభాషణ తెరవండి',
    startersTitle: 'లేదా తక్షణ సమాధానం కోసం సాధారణ ప్రశ్నపై నొక్కండి:',
    starters: [
      'పోలీసులు నా ఫిర్యాదు నమోదు చేయడానికి నిరాకరించారు — నా హక్కులు ఏమిటి?',
      'నా పెన్షన్ తిరస్కరణ నోటీసును సులభంగా వివరించండి',
      '18% వడ్డీకి ₹2,00,000 రుణం ఇస్తున్నారు — ఇది సురక్షితమేనా?',
    ],
    otherToolsTitle: 'ఇతర పౌర సాధనాలు',
    otherToolsSub: 'వాయిస్‌తో పాటు ప్రత్యేక సహాయకులు',
    legalDesc: 'FIR హక్కులు, పెన్షన్ ఆలస్యం, ఫిర్యాదు డ్రాఫ్ట్‌లు',
    docsDesc: 'PDF/ఫోటోలను స్కాన్ చేసి లోపాలను గుర్తించండి',
    financeDesc: 'లోన్ EMI, వడ్డీ & భద్రతా తనిఖీ',
    actionsDesc: 'సమర్పించే ముందు డ్రాఫ్ట్‌లను సమీక్షించండి',
    privacyNote: 'ఇది స్వతంత్ర AI గైడ్, ప్రభుత్వ పోర్టల్ కాదు. పత్రాలు మెమరీలో మాత్రమే పరిశీలించబడతాయి.',
  },
  voice: {
    title: 'TalkTantra తో మాట్లాడండి',
    subtitle: 'లైవ్ మాట్లాడండి, రికార్డ్ చేయండి లేదా టైప్ చేయండి — అన్ని మోడ్‌లలో సంభాషణ కొనసాగుతుంది.',
    voiceReplyOn: 'వాయిస్ సమాధానం: ఆన్',
    voiceReplyOff: 'వాయిస్ సమాధానం: ఆఫ్',
    stopAudio: 'ఆడియో ఆపండి',
    tabLive: 'లైవ్ వాయిస్',
    tabRecord: 'రికార్డ్ & అడుగు',
    tabText: 'టెక్స్ట్ చాట్',
    liveIdle: 'లైవ్ వాయిస్ ప్రారంభించడానికి నొక్కండి',
    liveStarting: 'మైక్రోఫోన్ అనుమతి అడుగుతోంది...',
    liveListening: 'వింటోంది — మీ ప్రశ్న చెప్పి ఆగండి',
    liveThinking: 'ఆలోచిస్తోంది — సమాధానం సిద్ధమవుతోంది...',
    liveSpeaking: 'మాట్లాడుతోంది — తదుపరి ప్రశ్నకు ఆపండి',
    livePaused: 'లైవ్ వాయిస్ విరామంలో ఉంది — కొనసాగించండి',
    btnInterrupt: 'ఆపి మాట్లాడండి',
    btnPause: 'విరామం',
    btnResume: 'కొనసాగించు',
    btnStop: 'ఆపు',
    readyTitle: 'మీ ప్రశ్న వినడానికి సిద్ధంగా ఉంది.',
    readySubtitle: 'లైవ్ వాయిస్, రికార్డ్ & అడుగు లేదా టెక్స్ట్ చాట్ ఉపయోగించండి.',
    thinking: 'స్పష్టమైన మార్గదర్శనం సిద్ధమవుతోంది...',
    tryAgain: 'మళ్ళీ ప్రయత్నించండి',
    listen: 'వినండి',
    stop: 'ఆపు',
    you: 'మీరు',
    aiGuide: 'TalkTantra AI గైడ్',
    textLabel: 'టైప్ చేయండి (టెక్స్ట్ చాట్)',
    textPlaceholder: 'మీ ప్రశ్నను ఇక్కడ రాయండి...',
    sendTextBtn: 'ప్రశ్న పంపండి',
    quickTopicsTitle: 'త్వరిత అంశాలు',
    quickTopics: [
      'స్థానిక పోలీస్ స్టేషన్ నా ఫిర్యాదు తీసుకోలేదు. నేను ఏమి చేయాలి?',
      'నా సీనియర్ సిటిజన్ పెన్షన్ సమాచారం లేకుండా ఆగిపోయింది. ఎలా చెక్ చేయాలి?',
      'RTI దరఖాస్తుకు ఏ పత్రాలు అవసరం?',
      'నా జీతంలో 45% EMI కి వెళ్లే రుణం తీసుకోవడం సురక్షితమేనా?',
    ],
    startNewTopic: 'కొత్త అంశం ప్రారంభించండి',
    textModeTitle: 'టెక్స్ట్ చాట్ మోడ్ సక్రియంగా ఉంది',
    textModeSubtitle: 'కుడి వైపు బాక్స్‌లో మీ ప్రశ్న రాయండి లేదా త్వరిత అంశాన్ని ఎంచుకోండి.',
  },
  modules: {
    legalTitle: 'చట్టపరమైన & ఫిర్యాదు సహాయకుడు',
    legalSubtitle: 'మీ సమస్యను వాయిస్ లేదా టెక్స్ట్ ద్వారా వివరించండి.',
    docsTitle: 'పత్రాల విశ్లేషణ',
    docsSubtitle: 'ప్రభుత్వ లేఖ లేదా ఫారం యొక్క PDF/ఫోటోను అప్‌లోడ్ చేసి సులభమైన సారాంశం పొందండి.',
    docsChooseFile: 'ఫైల్ ఎంచుకోండి',
    docsSampleBtn: 'నమూనా నోటీసు పరిశీలించండి',
    financeTitle: 'ఆర్థిక & రుణ భద్రతా సహాయకుడు',
    financeSubtitle: 'మీ ఆదాయం, ఖర్చులు మరియు రుణ వివరాలను నమోదు చేసి EMI మరియు భద్రతను తనిఖీ చేయండి.',
    actionsTitle: 'నా చర్యలు & డ్రాఫ్ట్‌లు',
    actionsSubtitle: 'డౌన్‌లోడ్ లేదా సమర్పించే ముందు డ్రాఫ్ట్‌లను సమీక్షించి ఆమోదించండి.',
    newDraftBtn: 'కొత్త ఖాళీ డ్రాఫ్ట్',
  },
};

const BN: Translations = {
  welcome: {
    badge: 'আপনার কণ্ঠ · আপনার অধিকার · আপনার শক্তি',
    title: 'TalkTantra-এ স্বাগতম',
    subtitle: 'শুরু করতে আপনার নাম লিখুন এবং আপনার পছন্দের ভাষা বেছে নিন।',
    nameLabel: 'আপনার নাম',
    namePlaceholder: 'যেমন: অমিত দাস',
    languageLabel: 'ভাষা নির্বাচন করুন',
    continueBtn: 'চালিয়ে যান',
    nameRequired: 'চালিয়ে যেতে অনুগ্রহ করে আপনার নাম লিখুন।',
  },
  nav: {
    home: 'হোম',
    talk: 'AI-এর সাথে কথা বলুন',
    legal: 'আইনি সহায়তা',
    documents: 'নথি বিশ্লেষণ',
    finance: 'আর্থিক সহায়ক',
    actions: 'আমার খসড়া',
    homeShort: 'হোম',
    talkShort: 'কথা বলুন',
    legalShort: 'আইন',
    documentsShort: 'নথি',
    financeShort: 'অর্থ',
    languageLabel: 'ভয়েস ও উত্তরের ভাষা',
    sidebarNote: 'স্বাধীন AI নাগরিক গাইড। জমা দেওয়ার আগে সরকারি তথ্য যাচাই করুন।',
    topTagline: 'স্বাধীন AI নাগরিক সহায়তা · আপনার অনুমতি ছাড়া কিছু জমা দেওয়া হয় না',
    footerLeft: 'TalkTantra — আপনার কণ্ঠ। আপনার অধিকার। আপনার শক্তি।',
    footerRight: 'স্বাধীন AI নাগরিক সহায়তা · শুধুমাত্র নির্দেশনার জন্য',
    greetingPrefix: 'নমস্কার,',
    changeProfile: 'নাম / ভাষা বদলান',
  },
  home: {
    tagline: 'আপনার কণ্ঠ · আপনার অধিকার · আপনার শক্তি',
    heroTitle: 'স্বাভাবিকভাবে কথা বলুন। টাইপ না করেই স্পষ্ট উত্তর পান।',
    heroSubtitle:
      'মাইক্রোফোনে ট্যাপ করে আপনার সরকারি, আইনি, নথি বা ঋণ সংক্রান্ত সমস্যা বলুন। TalkTantra সহজভাবে পথ দেখাবে।',
    micIdleLabel: 'মাইকে ট্যাপ করে আপনার সমস্যা বলুন',
    openVoiceBtn: 'সম্পূর্ণ ভয়েস কথোপকথন খুলুন',
    startersTitle: 'অথবা তাৎক্ষণিক উত্তরের জন্য একটি সাধারণ প্রশ্নে ট্যাপ করুন:',
    starters: [
      'পুলিশ আমার অভিযোগ নিতে অস্বীকার করেছে — আমার অধিকার কী?',
      'আমার পেনশন বাতিলের নোটিশটি সহজ ভাষায় বুঝিয়ে দিন',
      '১৮% সুদে ₹২,০০,০০০ ঋণের প্রস্তাব পেয়েছি — এটি কি নিরাপদ?',
    ],
    otherToolsTitle: 'অন্যান্য নাগরিক টুল',
    otherToolsSub: 'ভয়েসের পাশাপাশি বিশেষ সহায়ক',
    legalDesc: 'FIR অধিকার, পেনশন বিলম্ব, অভিযোগের খসড়া',
    docsDesc: 'PDF/ছবি স্ক্যান করুন, বাদ পড়া তথ্য খুঁজুন',
    financeDesc: 'ঋণের EMI, সুদ ও নিরাপত্তা যাচাই',
    actionsDesc: 'জমা দেওয়ার আগে খসড়া যাচাই ও অনুমোদন করুন',
    privacyNote: 'এটি স্বাধীন AI গাইড, সরকারি পোর্টাল নয়। নথি শুধু মেমোরিতেই বিশ্লেষণ করা হয়।',
  },
  voice: {
    title: 'TalkTantra-এর সাথে কথা বলুন',
    subtitle: 'লাইভ বলুন, রেকর্ড ও সম্পাদনা করুন বা টাইপ করুন — সব মোডে একই কথোপকথন বজায় থাকে।',
    voiceReplyOn: 'ভয়েস উত্তর: চালু',
    voiceReplyOff: 'ভয়েস উত্তর: বন্ধ',
    stopAudio: 'অডিও থামান',
    tabLive: 'লাইভ ভয়েস',
    tabRecord: 'রেকর্ড ও জিজ্ঞাসা',
    tabText: 'টেক্সট চ্যাট',
    liveIdle: 'লাইভ ভয়েস শুরু করতে ট্যাপ করুন',
    liveStarting: 'মাইক্রোফোনের অনুমতি চাওয়া হচ্ছে...',
    liveListening: 'শুনছি — আপনার প্রশ্ন বলুন, তারপর থামুন',
    liveThinking: 'ভাবছি — উত্তর তৈরি হচ্ছে...',
    liveSpeaking: 'বলছি — পরের প্রশ্নের জন্য থামিয়ে বলুন',
    livePaused: 'লাইভ ভয়েস বিরতিতে আছে — চালু করুন',
    btnInterrupt: 'থামিয়ে বলুন',
    btnPause: 'বিরতি',
    btnResume: 'চালু করুন',
    btnStop: 'থামান',
    readyTitle: 'আপনার প্রশ্ন শোনার জন্য প্রস্তুত।',
    readySubtitle: 'লাইভ ভয়েস, রেকর্ড ও জিজ্ঞাসা অথবা টেক্সট চ্যাট ব্যবহার করুন।',
    thinking: 'সহজ নির্দেশনা তৈরি হচ্ছে...',
    tryAgain: 'আবার চেষ্টা করুন',
    listen: 'শুনুন',
    stop: 'থামান',
    you: 'আপনি',
    aiGuide: 'TalkTantra AI গাইড',
    textLabel: 'লিখে জিজ্ঞাসা করুন (টেক্সট চ্যাট)',
    textPlaceholder: 'এখানে আপনার প্রশ্ন লিখুন...',
    sendTextBtn: 'প্রশ্ন পাঠান',
    quickTopicsTitle: 'দ্রুত বিষয়',
    quickTopics: [
      'স্থানীয় থানা আমার অভিযোগ নিতে অস্বীকার করেছে। আমি কী করতে পারি?',
      'আমার বার্ধক্য পেনশন কোনো নোটিশ ছাড়াই বন্ধ হয়ে গেছে। কীভাবে যাচাই করব?',
      'RTI আবেদনের জন্য কী কী নথি প্রয়োজন?',
      'বেতনের ৪৫% EMI-এ গেলে সেই ঋণ নেওয়া কি নিরাপদ?',
    ],
    startNewTopic: 'নতুন বিষয় শুরু করুন',
    textModeTitle: 'টেক্সট চ্যাট মোড চালু আছে',
    textModeSubtitle: 'ডানদিকের বাক্সে আপনার প্রশ্ন লিখুন অথবা দ্রুত বিষয় নির্বাচন করুন।',
  },
  modules: {
    legalTitle: 'আইনি ও অভিযোগ সহায়ক',
    legalSubtitle: 'কণ্ঠ বা লেখার মাধ্যমে আপনার সমস্যা জানান।',
    docsTitle: 'নথি বিশ্লেষণ',
    docsSubtitle: 'সরকারি চিঠি বা ফর্মের PDF/ছবি আপলোড করে সহজ সারাংশ ও ভুল যাচাই করুন।',
    docsChooseFile: 'ফাইল বেছে নিন',
    docsSampleBtn: 'নমুনা নোটিশ যাচাই করুন',
    financeTitle: 'আর্থিক ও ঋণ নিরাপত্তা সহায়ক',
    financeSubtitle: 'আপনার আয়, খরচ এবং ঋণের তথ্য দিয়ে প্রকৃত EMI ও নিরাপত্তা যাচাই করুন।',
    actionsTitle: 'আমার খসড়া ও পদক্ষেপ',
    actionsSubtitle: 'ডাউনলোড বা জমা দেওয়ার আগে খসড়াগুলি পর্যালোচনা ও অনুমোদন করুন।',
    newDraftBtn: 'নতুন খালি খসড়া',
  },
};

const MR: Translations = {
  welcome: {
    badge: 'तुमचा आवाज · तुमचे हक्क · तुमची शक्ती',
    title: 'TalkTantra मध्ये स्वागत आहे',
    subtitle: 'सुरू करण्यासाठी तुमचे नाव लिहा आणि तुमची भाषा निवडा.',
    nameLabel: 'तुमचे नाव',
    namePlaceholder: 'उदा., संजय पाटील',
    languageLabel: 'भाषा निवडा',
    continueBtn: 'पुढे जा',
    nameRequired: 'पुढे जाण्यासाठी कृपया तुमचे नाव लिहा.',
  },
  nav: {
    home: 'मुख्यपृष्ठ',
    talk: 'AI शी बोला',
    legal: 'कायदेशीर मदत',
    documents: 'कागदपत्र तपासणी',
    finance: 'आर्थिक सहाय्यक',
    actions: 'माझे मसुदे',
    homeShort: 'मुख्य',
    talkShort: 'बोला',
    legalShort: 'कायदा',
    documentsShort: 'कागदपत्रे',
    financeShort: 'आर्थिक',
    languageLabel: 'आवाज आणि उत्तराची भाषा',
    sidebarNote: 'स्वतंत्र AI नागरिक मार्गदर्शक. अर्ज सादर करण्यापूर्वी अधिकृत माहिती तपासा.',
    topTagline: 'स्वतंत्र AI नागरिक सहाय्य · तुमच्या परवानगीशिवाय काहीही सादर केले जात नाही',
    footerLeft: 'TalkTantra — तुमचा आवाज. तुमचे हक्क. तुमची शक्ती.',
    footerRight: 'स्वतंत्र AI नागरिक सहाय्य · केवळ मार्गदर्शनासाठी',
    greetingPrefix: 'नमस्कार,',
    changeProfile: 'नाव / भाषा बदला',
  },
  home: {
    tagline: 'तुमचा आवाज · तुमचे हक्क · तुमची शक्ती',
    heroTitle: 'सहजपणे बोला. टाइप न करता स्पष्ट उत्तरे मिळवा.',
    heroSubtitle:
      'मायक्रोफोन दाबा आणि तुमची सरकारी, कायदेशीर, कागदपत्र किंवा कर्जाची समस्या बोलून सांगा. TalkTantra सोप्या भाषेत मार्गदर्शन करेल.',
    micIdleLabel: 'माईक दाबा आणि तुमची समस्या बोला',
    openVoiceBtn: 'पूर्ण व्हॉइस संभाषण उघडा',
    startersTitle: 'किंवा त्वरित उत्तरासाठी सामान्य प्रश्नावर टॅप करा:',
    starters: [
      'पोलिसांनी माझी तक्रार नोंदवून घेण्यास नकार दिला — माझे हक्क काय आहेत?',
      'माझ्या पेन्शन नाकारल्याच्या नोटिशीचा अर्थ सोप्या शब्दांत सांगा',
      'मला 18% व्याजाने ₹2,00,000 चे कर्ज मिळत आहे — ते सुरक्षित आहे का?',
    ],
    otherToolsTitle: 'इतर नागरिक साधने',
    otherToolsSub: 'व्हॉइससोबत विशेष सहाय्यक साधने',
    legalDesc: 'FIR हक्क, पेन्शन विलंब, तक्रार मसुदे',
    docsDesc: 'PDF/फोटो तपासा, राहिलेल्या नोंदी शोधा',
    financeDesc: 'कर्ज EMI, व्याज आणि सुरक्षित बजेट तपासणी',
    actionsDesc: 'सादर करण्यापूर्वी मसुदे तपासा व मंजुरी द्या',
    privacyNote: 'हे स्वतंत्र AI मार्गदर्शक आहे, सरकारी पोर्टल नाही. कागदपत्रे केवळ मेमरीमध्ये तपासली जातात.',
  },
  voice: {
    title: 'TalkTantra शी बोला',
    subtitle: 'थेट बोला, रेकॉर्ड करून दुरुस्त करा किंवा टाइप करा — सर्व मोडमध्ये संभाषण टिकून राहते.',
    voiceReplyOn: 'व्हॉइस उत्तर: चालू',
    voiceReplyOff: 'व्हॉइस उत्तर: बंद',
    stopAudio: 'ऑडिओ थांबवा',
    tabLive: 'थेट व्हॉइस',
    tabRecord: 'रेकॉर्ड व विचारा',
    tabText: 'टेक्स्ट चॅट',
    liveIdle: 'थेट व्हॉइस सुरू करण्यासाठी टॅप करा',
    liveStarting: 'मायक्रोफोनची परवानगी घेत आहे...',
    liveListening: 'ऐकत आहे — तुमचा प्रश्न बोला, मग थांबा',
    liveThinking: 'विचार करत आहे — उत्तर तयार होत आहे...',
    liveSpeaking: 'बोलत आहे — पुढील प्रश्नासाठी थांबवा',
    livePaused: 'थेट व्हॉइस थांबले आहे — पुढे सुरू करा',
    btnInterrupt: 'थांबवा व बोला',
    btnPause: 'थांबवा',
    btnResume: 'पुन्हा सुरू करा',
    btnStop: 'बंद करा',
    readyTitle: 'तुमचा प्रश्न ऐकण्यासाठी तयार आहे.',
    readySubtitle: 'थेट व्हॉइस, रेकॉर्ड व विचारा किंवा टेक्स्ट चॅट वापरा.',
    thinking: 'स्पष्ट मार्गदर्शन तयार होत आहे...',
    tryAgain: 'पुन्हा प्रयत्न करा',
    listen: 'ऐका',
    stop: 'थांबवा',
    you: 'तुम्ही',
    aiGuide: 'TalkTantra AI मार्गदर्शक',
    textLabel: 'टाइप करून विचारा (टेक्स्ट चॅट)',
    textPlaceholder: 'तुमचा प्रश्न येथे लिहा...',
    sendTextBtn: 'प्रश्न पाठवा',
    quickTopicsTitle: 'त्वरित विषय',
    quickTopics: [
      'स्थानिक पोलिस ठाण्याने माझी तक्रार नोंदवण्यास नकार दिला. मी काय करू?',
      'माझी ज्येष्ठ नागरिक पेन्शन सूचनेशिवाय बंद झाली. कशी तपासू?',
      'RTI अर्जासाठी कोणती कागदपत्रे लागतात?',
      'पगाराच्या 45% रक्कम EMI मध्ये जाणारे कर्ज घेणे सुरक्षित आहे का?',
    ],
    startNewTopic: 'नवीन विषय सुरू करा',
    textModeTitle: 'टेक्स्ट चॅट मोड सुरू आहे',
    textModeSubtitle: 'उजवीकडे तुमचा प्रश्न लिहा किंवा त्वरित विषय निवडा.',
  },
  modules: {
    legalTitle: 'कायदेशीर आणि तक्रार सहाय्यक',
    legalSubtitle: 'तुमची समस्या बोलून किंवा लिहून सांगा.',
    docsTitle: 'कागदपत्र विश्लेषण',
    docsSubtitle: 'सरकारी पत्र किंवा अर्जाचा PDF/फोटो अपलोड करा आणि सोपा सारांश मिळवा.',
    docsChooseFile: 'फाइल निवडा',
    docsSampleBtn: 'नमुना नोटिस तपासा',
    financeTitle: 'आर्थिक व कर्ज सुरक्षा सहाय्यक',
    financeSubtitle: 'तुमचे उत्पन्न, खर्च आणि कर्जाची माहिती देऊन EMI व सुरक्षितता तपासा.',
    actionsTitle: 'माझ्या कृती आणि मसुदे',
    actionsSubtitle: 'डाउनलोड किंवा सादर करण्यापूर्वी मसुदे तपासा आणि मंजुरी द्या.',
    newDraftBtn: 'नवीन कोरा मसुदा',
  },
};

const KN: Translations = {
  welcome: {
    badge: 'ನಿಮ್ಮ ಧ್ವನಿ · ನಿಮ್ಮ ಹಕ್ಕುಗಳು · ನಿಮ್ಮ ಶಕ್ತಿ',
    title: 'TalkTantra ಗೆ ಸ್ವಾಗತ',
    subtitle: 'ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    nameLabel: 'ನಿಮ್ಮ ಹೆಸರು',
    namePlaceholder: 'ಉದಾ., ರಮೇಶ್',
    languageLabel: 'ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    continueBtn: 'ಮುಂದುವರಿಸಿ',
    nameRequired: 'ಮುಂದುವರಿಸಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.',
  },
  nav: {
    home: 'ಮುಖಪುಟ',
    talk: 'AI ಜೊತೆ ಮಾತನಾಡಿ',
    legal: 'ಕಾನೂನು ಸಹಾಯ',
    documents: 'ದಾಖಲೆ ವಿಶ್ಲೇಷಣೆ',
    finance: 'ಹಣಕಾಸು ಸಹಾಯಕ',
    actions: 'ನನ್ನ ಕರಡುಗಳು',
    homeShort: 'ಮುಖಪುಟ',
    talkShort: 'ಮಾತನಾಡಿ',
    legalShort: 'ಕಾನೂನು',
    documentsShort: 'ದಾಖಲೆ',
    financeShort: 'ಹಣಕಾಸು',
    languageLabel: 'ಧ್ವನಿ ಮತ್ತು ಉತ್ತರದ ಭಾಷೆ',
    sidebarNote: 'ಸ್ವತಂತ್ರ AI ನಾಗರಿಕ ಮಾರ್ಗದರ್ಶಿ. ಸಲ್ಲಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    topTagline: 'ಸ್ವತಂತ್ರ AI ನಾಗರಿಕ ಸಹಾಯ · ನಿಮ್ಮ ಅನುಮತಿಯಿಲ್ಲದೆ ಏನನ್ನೂ ಸಲ್ಲಿಸಲಾಗುವುದಿಲ್ಲ',
    footerLeft: 'TalkTantra — ನಿಮ್ಮ ಧ್ವನಿ. ನಿಮ್ಮ ಹಕ್ಕುಗಳು. ನಿಮ್ಮ ಶಕ್ತಿ.',
    footerRight: 'ಸ್ವತಂತ್ರ AI ನಾಗರಿಕ ಸಹಾಯ · ಮಾಹಿತಿಗಾಗಿ ಮಾತ್ರ',
    greetingPrefix: 'ನಮಸ್ಕಾರ,',
    changeProfile: 'ಹೆಸರು / ಭಾಷೆ ಬದಲಿಸಿ',
  },
  home: {
    tagline: 'ನಿಮ್ಮ ಧ್ವನಿ · ನಿಮ್ಮ ಹಕ್ಕುಗಳು · ನಿಮ್ಮ ಶಕ್ತಿ',
    heroTitle: 'ಸಹಜವಾಗಿ ಮಾತನಾಡಿ. ಟೈಪ್ ಮಾಡದೆಯೇ ಸ್ಪಷ್ಟ ಉತ್ತರ ಪಡೆಯಿರಿ.',
    heroSubtitle:
      'ಮೈಕ್ರೋಫೋನ್ ಒತ್ತಿ ನಿಮ್ಮ ಸರ್ಕಾರಿ, ಕಾನೂನು, ದಾಖಲೆ ಅಥವಾ ಸಾಲದ ಸಮಸ್ಯೆಯನ್ನು ಹೇಳಿ. TalkTantra ಸರಳವಾಗಿ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತದೆ.',
    micIdleLabel: 'ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಹೇಳಿ',
    openVoiceBtn: 'ಪೂರ್ಣ ಧ್ವನಿ ಸಂಭಾಷಣೆ ತೆರೆಯಿರಿ',
    startersTitle: 'ಅಥವಾ ತಕ್ಷಣದ ಉತ್ತರಕ್ಕಾಗಿ ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಯನ್ನು ಒತ್ತಿರಿ:',
    starters: [
      'ಪೊಲೀಸರು ನನ್ನ ದೂರು ದಾಖಲಿಸಲು ನಿರಾಕರಿಸಿದರು — ನನ್ನ ಹಕ್ಕುಗಳೇನು?',
      'ನನ್ನ ಪಿಂಚಣಿ ತಿರಸ್ಕಾರ ನೋಟೀಸ್ ಅನ್ನು ಸರಳವಾಗಿ ವಿವರಿಸಿ',
      '18% ಬಡ್ಡಿಯಲ್ಲಿ ₹2,00,000 ಸಾಲ ಸಿಗುತ್ತಿದೆ — ಇದು ಸುರಕ್ಷಿತವೇ?',
    ],
    otherToolsTitle: 'ಇತರ ನಾಗರಿಕ ಸಾಧನಗಳು',
    otherToolsSub: 'ಧ್ವನಿಯೊಂದಿಗೆ ವಿಶೇಷ ಸಹಾಯಕರು',
    legalDesc: 'FIR ಹಕ್ಕುಗಳು, ಪಿಂಚಣಿ ವಿಳಂಬ, ದೂರು ಕರಡುಗಳು',
    docsDesc: 'PDF/ಫೋಟೋ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ, ಬಿಟ್ಟಿರುವ ಮಾಹಿತಿ ಗುರುತಿಸಿ',
    financeDesc: 'ಸಾಲದ EMI, ಬಡ್ಡಿ ಮತ್ತು ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆ',
    actionsDesc: 'ಸಲ್ಲಿಸುವ ಮೊದಲು ಕರಡುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಿ',
    privacyNote: 'ಇದು ಸ್ವತಂತ್ರ AI ಮಾರ್ಗದರ್ಶಿ, ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ಅಲ್ಲ. ದಾಖಲೆಗಳು ಮೆಮೊರಿಯಲ್ಲಿ ಮಾತ್ರ ವಿಶ್ಲೇಷಿಸಲ್ಪಡುತ್ತವೆ.',
  },
  voice: {
    title: 'TalkTantra ಜೊತೆ ಮಾತನಾಡಿ',
    subtitle: 'ಲೈವ್ ಮಾತನಾಡಿ, ರೆಕಾರ್ಡ್ ಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ — ಎಲ್ಲಾ ಮೋಡ್‌ಗಳಲ್ಲಿ ಒಂದೇ ಸಂಭಾಷಣೆ ಮುಂದುವರಿಯುತ್ತದೆ.',
    voiceReplyOn: 'ಧ್ವನಿ ಉತ್ತರ: ಆನ್',
    voiceReplyOff: 'ಧ್ವನಿ ಉತ್ತರ: ಆಫ್',
    stopAudio: 'ಆಡಿಯೋ ನಿಲ್ಲಿಸಿ',
    tabLive: 'ಲೈವ್ ಧ್ವನಿ',
    tabRecord: 'ರೆಕಾರ್ಡ್ & ಕೇಳಿ',
    tabText: 'ಪಠ್ಯ ಚಾಟ್',
    liveIdle: 'ಲೈವ್ ಧ್ವನಿ ಪ್ರಾರಂಭಿಸಲು ಒತ್ತಿರಿ',
    liveStarting: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಕೇಳುತ್ತಿದೆ...',
    liveListening: 'ಕೇಳುತ್ತಿದೆ — ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಹೇಳಿ, ನಂತರ ನಿಲ್ಲಿ',
    liveThinking: 'ಯೋಚಿಸುತ್ತಿದೆ — ಉತ್ತರ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    liveSpeaking: 'ಮಾತನಾಡುತ್ತಿದೆ — ಮುಂದಿನ ಪ್ರಶ್ನೆಗೆ ತಡೆದು ಹೇಳಿ',
    livePaused: 'ಲೈವ್ ಧ್ವನಿ ವಿರಾಮದಲ್ಲಿದೆ — ಮುಂದುವರಿಸಿ',
    btnInterrupt: 'ತಡೆದು ಮಾತನಾಡಿ',
    btnPause: 'ವಿರಾಮ',
    btnResume: 'ಮುಂದುವರಿಸಿ',
    btnStop: 'ನಿಲ್ಲಿಸಿ',
    readyTitle: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕೇಳಲು ಸಿದ್ಧವಾಗಿದೆ.',
    readySubtitle: 'ಲೈವ್ ಧ್ವನಿ, ರೆಕಾರ್ಡ್ & ಕೇಳಿ ಅಥವಾ ಪಠ್ಯ ಚಾಟ್ ಬಳಸಿ.',
    thinking: 'ಸ್ಪಷ್ಟ ಮಾರ್ಗದರ್ಶನ ಸಿದ್ಧವಾಗುತ್ತಿದೆ...',
    tryAgain: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    listen: 'ಕೇಳಿ',
    stop: 'ನಿಲ್ಲಿಸಿ',
    you: 'ನೀವು',
    aiGuide: 'TalkTantra AI ಮಾರ್ಗದರ್ಶಿ',
    textLabel: 'ಟೈಪ್ ಮಾಡಿ ಕೇಳಿ (ಪಠ್ಯ ಚಾಟ್)',
    textPlaceholder: 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ...',
    sendTextBtn: 'ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿ',
    quickTopicsTitle: 'ತ್ವರಿತ ವಿಷಯಗಳು',
    quickTopics: [
      'ಸ್ಥಳೀಯ ಪೊಲೀಸ್ ಠಾಣೆ ನನ್ನ ದೂರು ದಾಖಲಿಸಲು ನಿರಾಕರಿಸಿದೆ. ನಾನು ಏನು ಮಾಡಲಿ?',
      'ನನ್ನ ಹಿರಿಯ ನಾಗರಿಕ ಪಿಂಚಣಿ ಸೂಚನೆ ಇಲ್ಲದೆ ನಿಂತಿದೆ. ಹೇಗೆ ಪರಿಶೀಲಿಸಲಿ?',
      'RTI ಅರ್ಜಿಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?',
      'ಸಂಬಳದ 45% EMI ಗೆ ಹೋಗುವ ಸಾಲ ತೆಗೆದುಕೊಳ್ಳುವುದು ಸುರಕ್ಷಿತವೇ?',
    ],
    startNewTopic: 'ಹೊಸ ವಿಷಯ ಪ್ರಾರಂಭಿಸಿ',
    textModeTitle: 'ಪಠ್ಯ ಚಾಟ್ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ',
    textModeSubtitle: 'ಬಲಭಾಗದ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಬರೆಯಿರಿ ಅಥವಾ ತ್ವರಿತ ವಿಷಯ ಆರಿಸಿ.',
  },
  modules: {
    legalTitle: 'ಕಾನೂನು ಮತ್ತು ದೂರು ಸಹಾಯಕ',
    legalSubtitle: 'ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ.',
    docsTitle: 'ದಾಖಲೆ ವಿಶ್ಲೇಷಣೆ',
    docsSubtitle: 'ಸರ್ಕಾರಿ ಪತ್ರ ಅಥವಾ ಅರ್ಜಿಯ PDF/ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಸರಳ ಸಾರಾಂಶ ಪಡೆಯಿರಿ.',
    docsChooseFile: 'ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ',
    docsSampleBtn: 'ಮಾದರಿ ನೋಟೀಸ್ ಪರೀಕ್ಷಿಸಿ',
    financeTitle: 'ಹಣಕಾಸು ಮತ್ತು ಸಾಲ ಸುರಕ್ಷತಾ ಸಹಾಯಕ',
    financeSubtitle: 'ನಿಮ್ಮ ಆದಾಯ, ಖರ್ಚು ಮತ್ತು ಸಾಲದ ವಿವರ ನಮೂದಿಸಿ EMI ಮತ್ತು ಸುರಕ್ಷತೆ ಪರಿಶೀಲಿಸಿ.',
    actionsTitle: 'ನನ್ನ ಕ್ರಿಯೆಗಳು ಮತ್ತು ಕರಡುಗಳು',
    actionsSubtitle: 'ಡೌನ್‌ಲೋಡ್ ಅಥವಾ ಸಲ್ಲಿಸುವ ಮೊದಲು ಕರಡುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಿ.',
    newDraftBtn: 'ಹೊಸ ಖಾಲಿ ಕರಡು',
  },
};

const DICTIONARIES: Record<SupportedLanguage, Translations> = {
  'en-IN': EN,
  'hi-IN': HI,
  'ta-IN': TA,
  'te-IN': TE,
  'bn-IN': BN,
  'mr-IN': MR,
  'kn-IN': KN,
};

export function getTranslations(language: SupportedLanguage): Translations {
  return DICTIONARIES[language] || EN;
}

