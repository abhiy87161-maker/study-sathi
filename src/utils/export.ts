import {
  AttendanceRecord,
  LibraryFee,
  MockTest,
  RevisionItem,
  StudySession,
  TodoItem,
  UserProfile,
} from '../types/models';
import { formatHoursMinutes, formatReadableDate } from './date';

function escapeCsv(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename: string, headers: string[], rows: unknown[][]): void {
  const csv = [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAllRecordsCsv(
  profile: UserProfile,
  sessions: StudySession[],
  todos: TodoItem[],
  mocks: MockTest[],
  revisions: RevisionItem[],
  attendance: AttendanceRecord[],
  fees: LibraryFee[]
): void {
  const rows: unknown[][] = [];
  sessions.forEach((s) => {
    rows.push(['Study Session', s.date, s.subject, s.taskTitle || '', formatHoursMinutes(s.durationSeconds), `Break: ${formatHoursMinutes(s.breakDurationSeconds)}`]);
  });
  todos.forEach((t) => {
    rows.push(['To-Do', t.date, t.subject, t.title, t.completed ? 'Completed' : 'Pending', formatHoursMinutes(t.timeSpentSeconds)]);
  });
  mocks.forEach((m) => {
    rows.push(['Mock Test', m.testDate, m.examName, m.mockName, `${m.obtainedMarks}/${m.totalMarks}`, `Accuracy: ${m.accuracyPercent}%`]);
  });
  revisions.forEach((r) => {
    rows.push(['Revision', r.revisionDate, r.subject, `${r.chapter} - ${r.topic}`, `Rev #${r.revisionNumber}`, `Next: ${r.nextRevisionDate}`]);
  });
  attendance.forEach((a) => {
    rows.push(['Attendance', a.date, a.status, `${a.entryTime} - ${a.exitTime}`, `${a.hours}h`, a.reason]);
  });
  fees.forEach((f) => {
    rows.push(['Library Fee', f.monthKey, f.status, `Fee: ${f.monthlyFee}`, `Paid: ${f.amountPaid}`, `Remaining: ${f.remainingAmount}`]);
  });
  downloadCsv(`study-sathi-${profile.displayName.toLowerCase().replace(/\s+/g, '-')}-records.csv`, ['Type', 'Date', 'Category', 'Title', 'Value', 'Notes'], rows);
}

export function exportPrintableReport(
  profile: UserProfile,
  summaryTitle: string,
  stats: { label: string; value: string }[],
  subjectRows: { subject: string; durationSec: number }[],
  recentMocks: MockTest[]
): void {
  const safeName = profile.displayName.replace(/[<>&"]/g, '');
  const safeTitle = summaryTitle.replace(/[<>&"]/g, '');

  const statHtml = stats
    .map(
      (s) =>
        `<div style="border:1px solid #E2E8F0;border-radius:10px;padding:12px;">
          <div style="font-size:11px;color:#788195;">${s.label.replace(/[<>&"]/g, '')}</div>
          <div style="font-size:20px;font-weight:700;color:#172554;margin-top:4px;">${s.value.replace(/[<>&"]/g, '')}</div>
        </div>`
    )
    .join('');

  const subjHtml = subjectRows
    .map(
      (r) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #F1F5F9;">${r.subject.replace(/[<>&"]/g, '')}</td><td style="padding:8px;border-bottom:1px solid #F1F5F9;text-align:right;font-family:monospace;">${formatHoursMinutes(r.durationSec)}</td></tr>`
    )
    .join('');

  const mockHtml = recentMocks
    .slice(0, 10)
    .map(
      (m) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #F1F5F9;">${formatReadableDate(m.testDate)}</td><td style="padding:8px;border-bottom:1px solid #F1F5F9;">${m.mockName.replace(/[<>&"]/g, '')}</td><td style="padding:8px;border-bottom:1px solid #F1F5F9;text-align:right;">${m.obtainedMarks}/${m.totalMarks}</td><td style="padding:8px;border-bottom:1px solid #F1F5F9;text-align:right;">${m.accuracyPercent}%</td></tr>`
    )
    .join('');

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
    <html>
      <head>
        <title>Study Sathi Report - ${safeName}</title>
      </head>
      <body style="font-family:system-ui,sans-serif;color:#172033;padding:32px;max-width:760px;margin:0 auto;">
        <div style="border-bottom:2px solid #172554;padding-bottom:12px;margin-bottom:20px;">
          <h1 style="margin:0;color:#172554;font-size:24px;">Study Sathi — ${safeTitle}</h1>
          <p style="margin:4px 0 0;color:#788195;font-size:13px;">${safeName} · Generated ${new Date().toLocaleDateString('en-IN')}</p>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px;">${statHtml}</div>
        <h2 style="font-size:16px;color:#172554;margin-bottom:8px;">Subject-wise Study Time</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:24px;">
          ${subjHtml || '<tr><td style="padding:8px;color:#788195;">No study sessions recorded.</td></tr>'}
        </table>
        <h2 style="font-size:16px;color:#172554;margin-bottom:8px;">Mock Test Performance</h2>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          ${mockHtml || '<tr><td style="padding:8px;color:#788195;">No mock tests recorded.</td></tr>'}
        </table>
      </body>
    </html>`);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 1000);
  }, 250);
}
