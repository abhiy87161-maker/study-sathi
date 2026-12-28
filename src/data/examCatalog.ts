export type ExamCategory = 'SSC' | 'Banking' | 'Railway' | 'Teaching';
export type SubjectKind = 'compulsory' | 'optional' | 'stream';
export type TeachingStream = 'math_science' | 'social_studies';
export type OptionalTeachingLanguage = 'English' | 'Sanskrit' | 'Urdu';
export type SubjectDisplayMode = 'English' | 'Hindi' | 'Bilingual';

export interface ChapterTemplate {
  id: string;
  nameEn: string;
  nameHi: string;
  topics: { id: string; nameEn: string; nameHi: string }[];
}

export interface SubjectTemplate {
  key: string;
  nameEn: string;
  nameHi: string;
  chapters: ChapterTemplate[];
}

export interface ExamSubjectRef {
  subjectKey: string;
  kind: SubjectKind;
  streamGroup?: 'math_science' | 'social_studies' | 'teaching_lang2' | 'banking_lang';
  noteEn?: string;
  noteHi?: string;
}

export interface ExamDefinition {
  id: string;
  category: ExamCategory;
  name: string;
  shortName: string;
  syllabusVersion: string;
  subjects: ExamSubjectRef[];
}

export const SYLLABUS_CATALOG_VERSION = '2026.1 (Latest Configured Templates)';

const ch = (id: string, nameEn: string, nameHi: string, topics: [string, string][]): ChapterTemplate => ({
  id,
  nameEn,
  nameHi,
  topics: topics.map(([en, hi], i) => ({
    id: `${id}_t${i + 1}`,
    nameEn: en,
    nameHi: hi,
  })),
});

export const SUBJECT_TEMPLATES: Record<string, SubjectTemplate> = {
  maths: {
    key: 'maths',
    nameEn: 'Mathematics / Quant',
    nameHi: 'गणित / संख्यात्मक योग्यता',
    chapters: [
      ch('maths_num', 'Number System & Simplification', 'संख्या पद्धति एवं सरलीकरण', [
        ['Divisibility & Remainder', 'विभाज्यता एवं शेषफल'],
        ['HCF & LCM', 'म.स. एवं ल.स.'],
        ['Surds & Indices', 'करणी एवं घातांक'],
      ]),
      ch('maths_arith', 'Arithmetic', 'अंकगणित', [
        ['Percentage', 'प्रतिशत'],
        ['Profit, Loss & Discount', 'लाभ, हानि एवं बट्टा'],
        ['Ratio & Proportion', 'अनुपात एवं समानुपात'],
        ['SI & CI', 'साधारण एवं चक्रवृद्धि ब्याज'],
        ['Time, Work & Pipes', 'समय, कार्य एवं पाइप'],
        ['Time, Speed & Distance', 'समय, चाल एवं दूरी'],
        ['Average & Mixture', 'औसत एवं मिश्रण'],
      ]),
      ch('maths_alg', 'Algebra', 'बीजगणित', [
        ['Linear & Quadratic Equations', 'रैखिक एवं द्विघात समीकरण'],
        ['Algebraic Identities', 'बीजगणितीय सर्वसमिकाएँ'],
      ]),
      ch('maths_geom', 'Geometry & Mensuration', 'ज्यामिति एवं क्षेत्रमिति', [
        ['Triangles & Circles', 'त्रिभुज एवं वृत्त'],
        ['2D Area & Perimeter', '2D क्षेत्रफल एवं परिमाप'],
        ['3D Volume & Surface Area', '3D आयतन एवं पृष्ठीय क्षेत्रफल'],
      ]),
      ch('maths_trig', 'Trigonometry', 'त्रिकोणमिति', [
        ['Ratios & Identities', 'त्रिकोणमितीय अनुपात एवं सर्वसमिकाएँ'],
        ['Height & Distance', 'ऊँचाई एवं दूरी'],
      ]),
      ch('maths_di', 'Data Interpretation', 'डेटा व्याख्या (DI)', [
        ['Bar, Pie & Line Graphs', 'दंड, पाई एवं रेखा ग्राफ'],
        ['Table & Caselet DI', 'तालिका एवं केसलेट'],
      ]),
    ],
  },
  reasoning: {
    key: 'reasoning',
    nameEn: 'Reasoning',
    nameHi: 'तर्कशक्ति (रीजनिंग)',
    chapters: [
      ch('reas_analogy', 'Analogy, Classification & Series', 'सादृश्यता, वर्गीकरण एवं श्रृंखला', [
        ['Number & Letter Series', 'संख्या एवं अक्षर श्रृंखला'],
        ['Coding-Decoding', 'कोडिंग-डिकोडिंग'],
      ]),
      ch('reas_logic', 'Syllogism & Logical Reasoning', 'न्याय निगमन एवं तार्किक', [
        ['Syllogism', 'न्याय निगमन'],
        ['Statement & Assumption', 'कथन एवं पूर्वधारणा'],
        ['Inequalities', 'असमानताएँ'],
      ]),
      ch('reas_puzzle', 'Seating Arrangement & Puzzles', 'बैठक व्यवस्था एवं पहेलियाँ', [
        ['Linear & Circular Seating', 'रेखीय एवं वृत्ताकार बैठक'],
        ['Floor & Box Puzzles', 'फ्लोर एवं बॉक्स पहेली'],
      ]),
      ch('reas_rel', 'Blood Relation & Direction', 'रक्त संबंध एवं दिशा', [
        ['Family Tree', 'रक्त संबंध'],
        ['Direction & Distance', 'दिशा एवं दूरी'],
      ]),
      ch('reas_nonverb', 'Non-Verbal & Order', 'अभाषिक एवं क्रम', [
        ['Mirror & Water Images', 'दर्पण एवं जल प्रतिबिंब'],
        ['Order, Ranking & Calendar', 'क्रम, रैंकिंग एवं कैलेंडर'],
        ['Dice & Cube', 'पासा एवं घन'],
      ]),
    ],
  },
  english: {
    key: 'english',
    nameEn: 'English Language',
    nameHi: 'अंग्रेजी भाषा',
    chapters: [
      ch('eng_gram', 'Grammar & Error Spotting', 'व्याकरण एवं त्रुटि पहचान', [
        ['Tenses & Subject-Verb Agreement', 'काल एवं कर्ता-क्रिया सहमति'],
        ['Prepositions & Articles', 'पूर्वसर्ग एवं आर्टिकल्स'],
        ['Active-Passive & Narration', 'वाच्य एवं कथन'],
      ]),
      ch('eng_vocab', 'Vocabulary', 'शब्दावली', [
        ['Synonyms & Antonyms', 'पर्यायवाची एवं विलोम'],
        ['One-Word Substitution & Idioms', 'अनेक शब्दों के लिए एक शब्द एवं मुहावरे'],
      ]),
      ch('eng_rc', 'Reading & Cloze Test', 'पठन एवं क्लोज टेस्ट', [
        ['Reading Comprehension', 'अपठित गद्यांश'],
        ['Para Jumbles & Cloze Test', 'पैरा जंबल्स एवं क्लोज टेस्ट'],
      ]),
      ch('eng_ped', 'English Pedagogy (Teaching)', 'अंग्रेजी शिक्षणशास्त्र', [
        ['Language Acquisition & Learning', 'भाषा अर्जन एवं अधिगम'],
        ['LSRW Skills & Evaluation', 'LSRW कौशल एवं मूल्यांकन'],
      ]),
    ],
  },
  hindi: {
    key: 'hindi',
    nameEn: 'Hindi Language',
    nameHi: 'हिन्दी भाषा',
    chapters: [
      ch('hin_gram', 'Hindi Grammar', 'हिन्दी व्याकरण', [
        ['वर्णमाला एवं संधि', 'वर्णमाला एवं संधि'],
        ['समास, उपसर्ग एवं प्रत्यय', 'समास, उपसर्ग एवं प्रत्यय'],
        ['संज्ञा, सर्वनाम, विशेषण एवं क्रिया', 'संज्ञा, सर्वनाम, विशेषण एवं क्रिया'],
        ['कारक, काल एवं वाच्य', 'कारक, काल एवं वाच्य'],
      ]),
      ch('hin_vocab', 'Shabdavali', 'हिन्दी शब्दावली', [
        ['विलोम, पर्यायवाची एवं तत्सम-तद्भव', 'विलोम, पर्यायवाची एवं तत्सम-तद्भव'],
        ['मुहावरे एवं लोकोक्तियाँ', 'मुहावरे एवं लोकोक्तियाँ'],
      ]),
      ch('hin_comp', 'Comprehension & Literature', 'अपठित गद्यांश एवं साहित्य', [
        ['अपठित गद्यांश व पद्यांश', 'अपठित गद्यांश व पद्यांश'],
        ['प्रमुख रचनाएँ व कवि', 'प्रमुख रचनाएँ व कवि'],
      ]),
      ch('hin_ped', 'Hindi Pedagogy', 'हिन्दी भाषा शिक्षणशास्त्र', [
        ['भाषा कौशल एवं शिक्षण विधियाँ', 'भाषा कौशल एवं शिक्षण विधियाँ'],
      ]),
    ],
  },
  sanskrit: {
    key: 'sanskrit',
    nameEn: 'Sanskrit Language',
    nameHi: 'संस्कृत भाषा',
    chapters: [
      ch('san_gram', 'Sanskrit Vyakaran', 'संस्कृत व्याकरण', [
        ['Sandhi, Samas & Karak', 'संधि, समास एवं कारक'],
        ['Shabd Roop & Dhatu Roop', 'शब्द रूप एवं धातु रूप'],
      ]),
      ch('san_ped', 'Sanskrit Comprehension & Pedagogy', 'गद्यांश एवं संस्कृत शिक्षणशास्त्र', [
        ['Unseen Passage', 'अपठित गद्यांश'],
        ['Teaching Methods', 'शिक्षण विधियाँ'],
      ]),
    ],
  },
  urdu: {
    key: 'urdu',
    nameEn: 'Urdu Language',
    nameHi: 'उर्दू भाषा',
    chapters: [
      ch('urd_gram', 'Urdu Grammar & Comprehension', 'उर्दू व्याकरण एवं गद्यांश', [
        ['Qawaid & Vocabulary', 'क़वायद एवं अल्फ़ाज़'],
        ['Unseen Passage', 'अपठित इक्तिबास'],
      ]),
      ch('urd_ped', 'Urdu Pedagogy', 'उर्दू शिक्षणशास्त्र', [
        ['Language Teaching Methods', 'भाषा शिक्षण विधियाँ'],
      ]),
    ],
  },
  ga: {
    key: 'ga',
    nameEn: 'General Awareness',
    nameHi: 'सामान्य जागरूकता',
    chapters: [
      ch('ga_hist', 'History', 'इतिहास', [
        ['Ancient & Medieval India', 'प्राचीन एवं मध्यकालीन भारत'],
        ['Modern India & Freedom Movement', 'आधुनिक भारत एवं स्वतंत्रता संग्राम'],
      ]),
      ch('ga_geog', 'Geography', 'भूगोल', [
        ['Indian Geography & Rivers', 'भारतीय भूगोल एवं नदियाँ'],
        ['World Geography & Climate', 'विश्व भूगोल एवं जलवायु'],
      ]),
      ch('ga_polity', 'Indian Polity', 'भारतीय राजव्यवस्था', [
        ['Constitution & Fundamental Rights', 'संविधान एवं मौलिक अधिकार'],
        ['Parliament & Judiciary', 'संसद एवं न्यायपालिका'],
      ]),
      ch('ga_econ', 'Economics', 'अर्थव्यवस्था', [
        ['Budget, GST & Five-Year Plans', 'बजट, जीएसटी एवं पंचवर्षीय योजनाएँ'],
      ]),
      ch('ga_static', 'Static GK & Current Affairs', 'स्टैटिक जीके एवं करंट अफेयर्स', [
        ['Awards, Books & Appointments', 'पुरस्कार, पुस्तकें एवं नियुक्तियाँ'],
        ['Sports & National Schemes', 'खेल एवं राष्ट्रीय योजनाएँ'],
      ]),
    ],
  },
  banking_awareness: {
    key: 'banking_awareness',
    nameEn: 'Banking & Financial Awareness',
    nameHi: 'बैंकिंग एवं वित्तीय जागरूकता',
    chapters: [
      ch('ba_rbi', 'RBI & Monetary Policy', 'RBI एवं मौद्रिक नीति', [
        ['Repo, CRR, SLR & Inflation', 'रेपो, सीआरआर, एसएलआर एवं मुद्रास्फीति'],
        ['Banking Structure & Acts', 'बैंकिंग संरचना एवं अधिनियम'],
      ]),
      ch('ba_fin', 'Financial Markets & Schemes', 'वित्तीय बाज़ार एवं योजनाएँ', [
        ['Money & Capital Market', 'मुद्रा एवं पूंजी बाज़ार'],
        ['Financial Inclusion & Digital Banking', 'वित्तीय समावेशन एवं डिजिटल बैंकिंग'],
      ]),
      ch('ba_ca', 'Banking Current Affairs', 'बैंकिंग करंट अफेयर्स', [
        ['Monthly Economic Updates', 'मासिक आर्थिक समाचार'],
      ]),
    ],
  },
  computer: {
    key: 'computer',
    nameEn: 'Computer Knowledge',
    nameHi: 'कंप्यूटर ज्ञान',
    chapters: [
      ch('comp_basics', 'Computer Fundamentals', 'कंप्यूटर मूल सिद्धांत', [
        ['Hardware, Software & Memory', 'हार्डवेयर, सॉफ्टवेयर एवं मेमोरी'],
        ['Operating Systems', 'ऑपरेटिंग सिस्टम'],
      ]),
      ch('comp_office', 'MS Office & Shortcuts', 'एमएस ऑफिस एवं शॉर्टकट', [
        ['Word, Excel & PowerPoint', 'वर्ड, एक्सेल एवं पावरपॉइंट'],
      ]),
      ch('comp_net', 'Networking & Cyber Security', 'नेटवर्किंग एवं साइबर सुरक्षा', [
        ['Internet, Protocols & DBMS', 'इंटरनेट, प्रोटोकॉल एवं डेटाबेस'],
        ['Viruses & Security Basics', 'वायरस एवं सुरक्षा मूल बातें'],
      ]),
    ],
  },
  science: {
    key: 'science',
    nameEn: 'General Science',
    nameHi: 'सामान्य विज्ञान',
    chapters: [
      ch('sci_phy', 'Physics', 'भौतिक विज्ञान', [
        ['Motion, Force & Work', 'गति, बल एवं कार्य'],
        ['Light, Sound & Electricity', 'प्रकाश, ध्वनि एवं विद्युत'],
      ]),
      ch('sci_chem', 'Chemistry', 'रसायन विज्ञान', [
        ['Atomic Structure & Periodic Table', 'परमाणु संरचना एवं आवर्त सारणी'],
        ['Acids, Bases & Metals', 'अम्ल, क्षार एवं धातुएँ'],
      ]),
      ch('sci_bio', 'Biology', 'जीव विज्ञान', [
        ['Cell, Nutrition & Vitamins', 'कोशिका, पोषण एवं विटामिन'],
        ['Human Systems & Diseases', 'मानव तंत्र एवं रोग'],
      ]),
    ],
  },
  cdp: {
    key: 'cdp',
    nameEn: 'Child Development & Pedagogy',
    nameHi: 'बाल विकास एवं शिक्षणशास्त्र (CDP)',
    chapters: [
      ch('cdp_dev', 'Child Development', 'बाल विकास', [
        ['Growth & Stages of Development', 'वृद्धि एवं विकास की अवस्थाएँ'],
        ['Heredity & Environment', 'वंशानुक्रम एवं वातावरण'],
        ['Piaget, Vygotsky & Kohlberg', 'पियाजे, वायगोत्स्की एवं कोहलबर्ग'],
      ]),
      ch('cdp_inc', 'Inclusive Education', 'समावेशी शिक्षा', [
        ['Children with Special Needs', 'विशेष आवश्यकता वाले बच्चे'],
        ['Learning Disabilities', 'अधिगम अक्षमताएँ'],
      ]),
      ch('cdp_learn', 'Learning & Pedagogy', 'अधिगम एवं शिक्षणशास्त्र', [
        ['Motivation & Emotions', 'अभिप्रेरणा एवं संवेग'],
        ['CCE, Assessment & NCF/NEP', 'मूल्यांकन एवं एनईपी 2020'],
      ]),
    ],
  },
  evs: {
    key: 'evs',
    nameEn: 'Environmental Studies (EVS)',
    nameHi: 'पर्यावरण अध्ययन (EVS)',
    chapters: [
      ch('evs_themes', 'Core EVS Themes', 'मुख्य पर्यावरण विषय', [
        ['Family, Food & Shelter', 'परिवार, भोजन एवं आवास'],
        ['Water, Travel & Ecosystems', 'जल, यात्रा एवं पारिस्थितिकी'],
      ]),
      ch('evs_ped', 'EVS Pedagogy', 'पर्यावरण शिक्षणशास्त्र', [
        ['Integrated EVS & Activity Learning', 'एकीकृत पर्यावरण एवं गतिविधि आधारित शिक्षण'],
      ]),
    ],
  },
  sst: {
    key: 'sst',
    nameEn: 'Social Studies / Social Science',
    nameHi: 'सामाजिक अध्ययन / विज्ञान',
    chapters: [
      ch('sst_hist', 'History (NCERT 6–8)', 'इतिहास (NCERT)', [
        ['Early Societies to Modern India', 'प्रारंभिक समाज से आधुनिक भारत'],
      ]),
      ch('sst_geog', 'Geography (NCERT 6–8)', 'भूगोल (NCERT)', [
        ['Earth, Resources & Agriculture', 'पृथ्वी, संसाधन एवं कृषि'],
      ]),
      ch('sst_civics', 'Polity & Social Justice', 'नागरिक शास्त्र एवं सामाजिक न्याय', [
        ['Diversity, Democracy & Constitution', 'विविधता, लोकतंत्र एवं संविधान'],
      ]),
      ch('sst_ped', 'Social Science Pedagogy', 'सामाजिक विज्ञान शिक्षणशास्त्र', [
        ['Classroom Inquiry & Evaluation', 'कक्षा अन्वेषण एवं मूल्यांकन'],
      ]),
    ],
  },
  teaching_aptitude: {
    key: 'teaching_aptitude',
    nameEn: 'Teaching Skills & Life Skills',
    nameHi: 'शिक्षण कौशल एवं जीवन कौशल',
    chapters: [
      ch('ta_skills', 'Teaching Methods & Principles', 'शिक्षण विधियाँ एवं सिद्धांत', [
        ['Lesson Planning & Inclusive Class', 'पाठ योजना एवं समावेशी कक्षा'],
        ['RTE 2009 & NEP 2020', 'आरटीई 2009 एवं एनईपी 2020'],
      ]),
      ch('ta_life', 'Life Skills & Management', 'जीवन कौशल एवं प्रबंधन', [
        ['Professional Conduct & Motivation', 'व्यावसायिक आचरण एवं अभिप्रेरणा'],
      ]),
    ],
  },
  technical_trade: {
    key: 'technical_trade',
    nameEn: 'Basic Science, Engg. & Trade',
    nameHi: 'बुनियादी विज्ञान, इंजीनियरिंग एवं ट्रेड',
    chapters: [
      ch('tt_engg', 'Engineering Drawing & Units', 'इंजीनियरिंग ड्राइंग एवं इकाइयाँ', [
        ['Units, Measurements & Safety', 'मात्रक, मापन एवं सुरक्षा'],
        ['Levers, Simple Machines & Heat', 'उत्तोलक, सरल मशीनें एवं ऊष्मा'],
      ]),
      ch('tt_trade', 'Relevant Trade Theory', 'संबंधित ट्रेड सिद्धांत', [
        ['Electrical / Mechanical Basics', 'इलेक्ट्रिकल / मैकेनिकल मूल सिद्धांत'],
      ]),
    ],
  },
};

export const EXAM_CATALOG: ExamDefinition[] = [
  // SSC
  {
    id: 'SSC CGL',
    category: 'SSC',
    name: 'SSC CGL',
    shortName: 'CGL',
    syllabusVersion: 'SSC Tier 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory', noteEn: 'Tier 2 qualifying' },
    ],
  },
  {
    id: 'SSC CHSL',
    category: 'SSC',
    name: 'SSC CHSL',
    shortName: 'CHSL',
    syllabusVersion: 'SSC Tier 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory', noteEn: 'Tier 2 qualifying' },
    ],
  },
  {
    id: 'SSC MTS',
    category: 'SSC',
    name: 'SSC MTS',
    shortName: 'MTS',
    syllabusVersion: 'Session 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
    ],
  },
  {
    id: 'SSC GD',
    category: 'SSC',
    name: 'SSC GD',
    shortName: 'GD',
    syllabusVersion: 'CBE Latest',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Choose Hindi or English' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Choose Hindi or English' },
    ],
  },
  {
    id: 'SSC CPO',
    category: 'SSC',
    name: 'SSC CPO',
    shortName: 'CPO',
    syllabusVersion: 'Paper 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
    ],
  },

  // Banking
  {
    id: 'IBPS Clerk',
    category: 'Banking',
    name: 'IBPS Clerk',
    shortName: 'IBPS Clerk',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'IBPS PO',
    category: 'Banking',
    name: 'IBPS PO',
    shortName: 'IBPS PO',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'SBI Clerk',
    category: 'Banking',
    name: 'SBI Clerk',
    shortName: 'SBI Clerk',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'SBI PO',
    category: 'Banking',
    name: 'SBI PO',
    shortName: 'SBI PO',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'RRB Clerk',
    category: 'Banking',
    name: 'RRB Clerk',
    shortName: 'RRB Clerk',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Hindi or English' },
      { subjectKey: 'hindi', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Hindi or English' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'RRB PO',
    category: 'Banking',
    name: 'RRB PO',
    shortName: 'RRB PO',
    syllabusVersion: 'Prelims & Mains',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Hindi or English' },
      { subjectKey: 'hindi', kind: 'optional', streamGroup: 'banking_lang', noteEn: 'Hindi or English' },
      { subjectKey: 'banking_awareness', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },

  // Railway
  {
    id: 'Railway NTPC',
    category: 'Railway',
    name: 'Railway NTPC',
    shortName: 'NTPC',
    syllabusVersion: 'CBT 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
    ],
  },
  {
    id: 'Railway Group D',
    category: 'Railway',
    name: 'Railway Group D',
    shortName: 'Group D',
    syllabusVersion: 'CBT Latest',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
    ],
  },
  {
    id: 'Railway ALP',
    category: 'Railway',
    name: 'Railway ALP',
    shortName: 'ALP',
    syllabusVersion: 'CBT 1 & 2',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
      { subjectKey: 'technical_trade', kind: 'compulsory', noteEn: 'CBT 2 Part A & B' },
    ],
  },
  {
    id: 'Railway Technician',
    category: 'Railway',
    name: 'Railway Technician',
    shortName: 'Technician',
    syllabusVersion: 'CBT Latest',
    subjects: [
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
      { subjectKey: 'technical_trade', kind: 'optional', noteEn: 'Grade III / Trade' },
    ],
  },

  // Teaching
  {
    id: 'UPTET Paper 1',
    category: 'Teaching',
    name: 'UPTET Paper 1',
    shortName: 'UPTET P1',
    syllabusVersion: 'Primary (1–5)',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'sanskrit', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'urdu', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'evs', kind: 'compulsory' },
    ],
  },
  {
    id: 'CTET Paper 1',
    category: 'Teaching',
    name: 'CTET Paper 1',
    shortName: 'CTET P1',
    syllabusVersion: 'Primary (1–5)',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'sanskrit', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'urdu', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'evs', kind: 'compulsory' },
    ],
  },
  {
    id: 'UPTET Paper 2',
    category: 'Teaching',
    name: 'UPTET Paper 2',
    shortName: 'UPTET P2',
    syllabusVersion: 'Upper Primary (6–8)',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'sanskrit', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'urdu', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'maths', kind: 'stream', streamGroup: 'math_science' },
      { subjectKey: 'science', kind: 'stream', streamGroup: 'math_science' },
      { subjectKey: 'sst', kind: 'stream', streamGroup: 'social_studies' },
    ],
  },
  {
    id: 'CTET Paper 2',
    category: 'Teaching',
    name: 'CTET Paper 2',
    shortName: 'CTET P2',
    syllabusVersion: 'Upper Primary (6–8)',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'sanskrit', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'urdu', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'maths', kind: 'stream', streamGroup: 'math_science' },
      { subjectKey: 'science', kind: 'stream', streamGroup: 'math_science' },
      { subjectKey: 'sst', kind: 'stream', streamGroup: 'social_studies' },
    ],
  },
  {
    id: 'UP Primary Teacher',
    category: 'Teaching',
    name: 'UP Primary Teacher',
    shortName: 'UP PRT',
    syllabusVersion: 'Latest Template',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'teaching_aptitude', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'evs', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'UP Assistant Teacher',
    category: 'Teaching',
    name: 'UP Assistant Teacher',
    shortName: 'UP AT',
    syllabusVersion: 'Latest Template',
    subjects: [
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'teaching_aptitude', kind: 'compulsory' },
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'sanskrit', kind: 'optional', streamGroup: 'teaching_lang2' },
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
      { subjectKey: 'evs', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
  {
    id: 'Super TET',
    category: 'Teaching',
    name: 'Super TET',
    shortName: 'Super TET',
    syllabusVersion: 'Latest Template',
    subjects: [
      { subjectKey: 'hindi', kind: 'compulsory' },
      { subjectKey: 'english', kind: 'compulsory' },
      { subjectKey: 'sanskrit', kind: 'compulsory' },
      { subjectKey: 'science', kind: 'compulsory' },
      { subjectKey: 'maths', kind: 'compulsory' },
      { subjectKey: 'evs', kind: 'compulsory' },
      { subjectKey: 'cdp', kind: 'compulsory' },
      { subjectKey: 'teaching_aptitude', kind: 'compulsory' },
      { subjectKey: 'ga', kind: 'compulsory' },
      { subjectKey: 'reasoning', kind: 'compulsory' },
      { subjectKey: 'computer', kind: 'compulsory' },
    ],
  },
];

export const EXAM_CATEGORIES: ExamCategory[] = ['SSC', 'Banking', 'Railway', 'Teaching'];

export interface ResolvedSubject {
  key: string;
  nameEn: string;
  nameHi: string;
  kind: SubjectKind;
  mappedExams: string[];
  mappedCategories: ExamCategory[];
  chapters: ChapterTemplate[];
  isCustom: boolean;
}

export function formatSubjectLabel(
  subj: { nameEn: string; nameHi: string },
  mode: SubjectDisplayMode = 'English'
): string {
  if (mode === 'Hindi') return subj.nameHi || subj.nameEn;
  if (mode === 'Bilingual' && subj.nameHi && subj.nameHi !== subj.nameEn) {
    return `${subj.nameEn} (${subj.nameHi})`;
  }
  return subj.nameEn;
}

export function formatChapterLabel(
  chap: { nameEn: string; nameHi: string },
  mode: SubjectDisplayMode = 'English'
): string {
  if (mode === 'Hindi') return chap.nameHi || chap.nameEn;
  if (mode === 'Bilingual' && chap.nameHi && chap.nameHi !== chap.nameEn) {
    return `${chap.nameEn} · ${chap.nameHi}`;
  }
  return chap.nameEn;
}

export function resolveExamSubjects(params: {
  selectedExams: string[];
  teachingStream?: TeachingStream;
  optionalLanguages?: string[];
  bankingLanguage?: 'English' | 'Hindi';
  customSubjects?: string[];
}): ResolvedSubject[] {
  const {
    selectedExams,
    teachingStream = 'math_science',
    optionalLanguages = ['English'],
    bankingLanguage = 'English',
    customSubjects = [],
  } = params;

  const map = new Map<string, ResolvedSubject>();

  const examsToResolve = EXAM_CATALOG.filter((e) => selectedExams.includes(e.id));

  examsToResolve.forEach((exam) => {
    exam.subjects.forEach((ref) => {
      // Filter stream-specific Paper 2 subjects
      if (ref.streamGroup === 'math_science' && teachingStream !== 'math_science') return;
      if (ref.streamGroup === 'social_studies' && teachingStream !== 'social_studies') return;

      // Filter optional 2nd language for UPTET / CTET
      if (ref.streamGroup === 'teaching_lang2') {
        const langName = ref.subjectKey === 'english' ? 'English' : ref.subjectKey === 'sanskrit' ? 'Sanskrit' : 'Urdu';
        if (!optionalLanguages.includes(langName)) return;
      }

      // Filter Hindi/English option for RRB Clerk / PO / SSC GD
      if (ref.streamGroup === 'banking_lang') {
        const langName = ref.subjectKey === 'hindi' ? 'Hindi' : 'English';
        if (langName !== bankingLanguage) return;
      }

      const tpl = SUBJECT_TEMPLATES[ref.subjectKey];
      if (!tpl) return;

      const existing = map.get(tpl.key);
      if (existing) {
        if (!existing.mappedExams.includes(exam.name)) {
          existing.mappedExams.push(exam.name);
        }
        if (!existing.mappedCategories.includes(exam.category)) {
          existing.mappedCategories.push(exam.category);
        }
        // Compulsory overrides optional/stream if shared across exams
        if (ref.kind === 'compulsory') existing.kind = 'compulsory';
        else if (ref.kind === 'stream' && existing.kind === 'optional') existing.kind = 'stream';
      } else {
        map.set(tpl.key, {
          key: tpl.key,
          nameEn: tpl.nameEn,
          nameHi: tpl.nameHi,
          kind: ref.kind,
          mappedExams: [exam.name],
          mappedCategories: [exam.category],
          chapters: tpl.chapters,
          isCustom: false,
        });
      }
    });
  });

  // Append custom subjects cleanly (never duplicating)
  customSubjects.forEach((raw) => {
    const clean = raw.trim();
    if (!clean) return;
    const key = `custom_${clean.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        nameEn: clean,
        nameHi: clean,
        kind: 'optional',
        mappedExams: ['Custom'],
        mappedCategories: [],
        chapters: [],
        isCustom: true,
      });
    }
  });

  return Array.from(map.values());
}

export function getExamById(id: string): ExamDefinition | undefined {
  return EXAM_CATALOG.find((e) => e.id === id);
}

export function getSubjectDisplayNameByKey(key: string, mode: SubjectDisplayMode = 'English'): string {
  const tpl = SUBJECT_TEMPLATES[key];
  if (!tpl) return key.replace(/^custom_/, '').replace(/_/g, ' ');
  return formatSubjectLabel(tpl, mode);
}
