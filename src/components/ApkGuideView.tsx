import React from 'react';
import { CheckSquare, Shield, Smartphone, Terminal } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

const QA_CHECKLIST = [
  'Register Abhishek on Phone 1.',
  'Register Amrisha on Phone 2.',
  'Connect both through the Study Partner invitation code.',
  'Verify separate Blue and Pink dashboards.',
  'Add a To-Do task from Phone 1.',
  'Verify that it appears on Phone 2 in real time.',
  'Complete a task and verify cloud synchronization.',
  'Start a Study Timer and verify live partner status.',
  'Add a manual mock test record.',
  'Verify the partner can view permitted mock records.',
  'Verify the partner cannot edit or delete the other user’s records.',
  'Turn on Airplane mode and test offline persistence.',
  'Restore internet and verify automatic synchronization.',
  'Close and reopen both applications.',
  'Verify all saved records remain intact.',
];

export function ApkGuideView() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#172554]">
          <Smartphone className="w-5 h-5" />
          <h2 className="font-display text-base font-bold">Android APK Project Ready (com.studysathi.app)</h2>
        </div>
        <p className="text-xs text-[#788195] leading-relaxed">
          The complete native Capacitor Android project is included in <code className="font-mono text-[#172033]">/android</code> configured for Android 10–15 (API 29–35), Study Sathi launcher icons, Navy splash screen, required permissions, hardware back-button navigation, and Firebase offline sync. You can also install instantly on Chrome below while building the signed APK.
        </p>
        <PWAInstallButton />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#172554]">
          <Terminal className="w-5 h-5" />
          <h2 className="font-display text-base font-bold">Build Signed Release APK (Android Studio or GitHub Actions)</h2>
        </div>
        <p className="text-xs text-[#788195] leading-relaxed">
          This web runtime cannot execute Gradle/Java directly to compile a binary <code className="font-mono text-[#172033]">.apk</code>. Export this project and run either:
        </p>
        <pre className="rounded-xl bg-[#172554] text-slate-100 p-4 text-xs overflow-x-auto leading-relaxed font-mono">
{`# 1. Sync latest web build into /android
npm install
npm run build
npx cap sync android

# 2. Generate signing keystore (one time)
keytool -genkey -v -keystore android/study-sathi-release.jks \\
  -keyalg RSA -keysize 2048 -validity 10000 -alias studysathi

# 3. Copy android/keystore.properties.example -> android/keystore.properties
#    and fill in your keystore passwords

# 4. Build signed Release APK
cd android && ./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk`}
        </pre>
        <p className="text-xs text-[#788195] leading-relaxed">
          <strong>No Android Studio?</strong> Push this repository to GitHub and run the included workflow <code className="font-mono text-[#172033]">.github/workflows/build-android-apk.yml</code> in the <strong>Actions</strong> tab to download <code className="font-mono text-[#172033]">app-release.apk</code> directly. See <code className="font-mono text-[#172033]">ANDROID_BUILD_GUIDE.md</code> for full instructions.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#172554]">
          <Shield className="w-5 h-5" />
          <h2 className="font-display text-base font-bold">Firebase Setup &amp; Security Rules</h2>
        </div>
        <ol className="list-decimal pl-5 space-y-2 text-xs text-[#788195] leading-relaxed">
          <li>Cloud Firestore rules from <code className="font-mono text-[#172033]">firestore.rules</code> are deployed automatically to your provisioned project.</li>
          <li>For standalone APK login on both phones, open <strong>Firebase Console → Authentication → Sign-in method</strong> and enable <strong>Email/Password</strong> (embedded Android WebViews may block Google popup login).</li>
          <li>For cloud PDF backup, fee receipts, and avatar photo uploads across both phones, open <strong>Firebase Console → Storage</strong>, click Get Started, and paste the rules from <code className="font-mono text-[#172033]">storage.rules</code>.</li>
          <li>Transfer the signed <code className="font-mono text-[#172033]">app-release.apk</code> to Abhishek&apos;s and Amrisha&apos;s phones, allow <em>Install unknown apps</em>, and install.</li>
        </ol>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#172554]">
          <CheckSquare className="w-5 h-5" />
          <h2 className="font-display text-base font-bold">Two-Phone Quality Testing Checklist</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#172033]">
          {QA_CHECKLIST.map((item, i) => (
            <div key={i} className="flex items-start gap-2 py-1">
              <span className="font-mono text-[#788195] shrink-0">{String(i + 1).padStart(2, '0')}.</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
