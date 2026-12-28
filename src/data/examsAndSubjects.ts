export const EXAM_OPTIONS = [
  'SSC CGL',
  'SSC CHSL',
  'SSC MTS',
  'Banking',
  'IBPS Clerk',
  'IBPS PO',
  'RRB Clerk',
  'RRB PO',
  'Railway NTPC',
  'Railway Group D',
  'UP TET',
  'CTET',
  'Primary Teacher',
] as const;

export const DEFAULT_PDF_FOLDERS = [
  'Maths',
  'Reasoning',
  'History',
  'Geography',
  'Polity',
  'Economics',
  'General Science',
  'Static GK',
  'Current Affairs',
  'Hindi',
  'English',
  'Computer',
  'Teaching Aptitude',
  'Child Development and Pedagogy',
] as const;

export const EXAM_SUBJECT_SUGGESTIONS: Record<string, string[]> = {
  'SSC CGL': ['Maths', 'Reasoning', 'English', 'General Science', 'History', 'Geography', 'Polity', 'Economics', 'Static GK', 'Current Affairs', 'Computer'],
  'SSC CHSL': ['Maths', 'Reasoning', 'English', 'Static GK', 'Current Affairs', 'Computer'],
  'SSC MTS': ['Maths', 'Reasoning', 'English', 'Static GK', 'Current Affairs'],
  Banking: ['Maths', 'Reasoning', 'English', 'Current Affairs', 'Computer'],
  'IBPS Clerk': ['Maths', 'Reasoning', 'English', 'Current Affairs', 'Computer'],
  'IBPS PO': ['Maths', 'Reasoning', 'English', 'Current Affairs', 'Computer'],
  'RRB Clerk': ['Maths', 'Reasoning', 'Hindi', 'English', 'Current Affairs', 'Computer'],
  'RRB PO': ['Maths', 'Reasoning', 'Hindi', 'English', 'Current Affairs', 'Computer'],
  'Railway NTPC': ['Maths', 'Reasoning', 'General Science', 'History', 'Geography', 'Polity', 'Static GK', 'Current Affairs'],
  'Railway Group D': ['Maths', 'Reasoning', 'General Science', 'Current Affairs', 'Static GK'],
  'UP TET': ['Child Development and Pedagogy', 'Teaching Aptitude', 'Hindi', 'English', 'Mathematics', 'Environmental Studies'],
  CTET: ['Child Development and Pedagogy', 'Teaching Aptitude', 'Hindi', 'English', 'Mathematics', 'Environmental Studies'],
  'Primary Teacher': ['Child Development and Pedagogy', 'Teaching Aptitude', 'Hindi', 'English', 'Mathematics', 'Environmental Studies', 'Current Affairs', 'Computer'],
};

export const TEACHING_SUBJECTS = [
  'Child Development and Pedagogy',
  'Teaching Aptitude',
  'Hindi',
  'English',
  'Mathematics',
  'Environmental Studies',
];

export function getSuggestedSubjects(selectedExams: string[], customSubjects: string[] = []): string[] {
  const set = new Set<string>();
  selectedExams.forEach((exam) => {
    const list = EXAM_SUBJECT_SUGGESTIONS[exam];
    if (list) list.forEach((s) => set.add(s));
  });
  if (set.size === 0) {
    DEFAULT_PDF_FOLDERS.forEach((s) => set.add(s));
  }
  customSubjects.forEach((s) => {
    const trimmed = s.trim();
    if (trimmed) set.add(trimmed);
  });
  return Array.from(set);
}
