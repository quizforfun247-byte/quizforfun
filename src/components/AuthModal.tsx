import React, { useState } from "react";
import { LogOut, User, X } from "lucide-react";
import { TRIVIA_TOPICS } from "../data/seedData";
import type { UserProfile } from "../types/quizpulse";

interface AuthModalProps {
  open: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  onSignOut: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  profile,
  onClose,
  onSaveProfile,
  onSignOut,
}) => {
  const [name, setName] = useState(profile?.name || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [favoriteTopic, setFavoriteTopic] = useState(profile?.favoriteTopic || "Bengal");
  const [error, setError] = useState("");

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setError("Please enter your display name.");
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address or leave it blank.");
      return;
    }
    setError("");
    onSaveProfile({
      name: trimmedName,
      email: trimmedEmail,
      favoriteTopic,
      joinedAt: profile?.joinedAt || new Date().toISOString().slice(0, 10),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-[#f7f5f0] border border-stone-300 w-full max-w-md p-6 shadow-xl">
        <div className="flex items-start justify-between border-b border-stone-200 pb-4 mb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-amber-800 font-semibold">
              Optional Reader Profile
            </p>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-stone-900 mt-1">
              {profile ? "Your Profile" : "Sign Up (Optional)"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-500 hover:text-stone-900 p-1 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-stone-600 leading-relaxed mb-5">
          No account is required to use QuizPulse. Setting up a profile personalizes your Home desk, daily reading count, and favorite quiz topic inside this browser.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-stone-700 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Arindam Sen"
              className="w-full px-3 py-2 bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-stone-700 mb-1.5">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@example.com"
              className="w-full px-3 py-2 bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-stone-700 mb-1.5">
              Favorite Study Topic
            </label>
            <select
              value={favoriteTopic}
              onChange={(e) => setFavoriteTopic(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-stone-700"
            >
              {TRIVIA_TOPICS.filter((t) => t !== "All").map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

          <div className="flex items-center justify-between pt-3 border-t border-stone-200 gap-3">
            {profile ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Continue as Guest
              </button>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 text-stone-50 text-sm font-medium rounded-sm hover:bg-stone-800 transition cursor-pointer"
            >
              <User className="w-4 h-4" />
              {profile ? "Update Profile" : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
