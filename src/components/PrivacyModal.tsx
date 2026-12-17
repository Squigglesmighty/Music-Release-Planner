import { X, ShieldCheck } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrivacyModal({ isOpen, onClose }: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
    >
      <div className="w-full sm:max-w-xl bg-[#13131B] border border-[#272736] rounded-t-3xl sm:rounded-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#272736]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#A78BFA]" aria-hidden="true" />
            <h2 id="privacy-policy-title" className="text-lg font-semibold text-white">
              Privacy Policy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#D4D4E0] leading-relaxed">
          <p className="text-[#A1A1B5] text-xs">Effective date: December 2026</p>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">1. Data We Store</h3>
            <p>
              CueSheet stores only the account and planning details you enter: your sign-in email
              address, release titles, release types and target dates, track metadata (title, BPM,
              musical key, length, production stage), checklist tasks with due dates, and budget
              or expense entries in CAD.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">2. What We Do Not Collect</h3>
            <p>
              CueSheet does not upload, store, or process audio files, distribution credentials,
              payment card numbers, royalty statements, or third-party streaming analytics.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">3. Strict Account Isolation</h3>
            <p>
              Your releases and sub-records are stored in Google Firebase Firestore and protected by
              database security rules tied to your authenticated user ID. Other signed-in users
              cannot view, query, or modify your releases, tracks, checklist tasks, or expenses.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">4. Demo Mode</h3>
            <p>
              Choosing &ldquo;Try the demo&rdquo; loads a sample 4-track EP locally in your browser
              session without creating an account or writing any data to our database.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-white">5. Deleting Your Data</h3>
            <p>
              When you delete a release inside CueSheet, all associated tracks, checklist tasks, and
              expenses for that release are permanently removed from the database at the same time.
            </p>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-[#272736] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-medium rounded-lg transition-colors min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
