import type { ErrorCode, StaffRole } from "@occasio/contracts";

/**
 * Bangla is the source language. Its shape becomes the Messages type, so a text
 * missing from English stops the build instead of reaching a visitor. "satisfies"
 * does the same for a role or error code that has no text yet.
 */
export const bn = {
  common: {
    cancel: "বাতিল",
    close: "বন্ধ করুন",
    continue: "এগিয়ে যান",
    loading: "লোড হচ্ছে…",
    logIn: "লগ ইন",
    logOut: "লগ আউট",
    save: "সংরক্ষণ করুন",
    /** Names the other language, so a visitor who cannot read this one can find it. */
    switchLanguage: "English",
    tryAgain: "আবার চেষ্টা করুন",
  },
  countdown: {
    days: "দিন",
    hours: "ঘণ্টা",
    minutes: "মিনিট",
    seconds: "সেকেন্ড",
  },
  roles: {
    owner: "প্রধান অ্যাডমিন",
    admin: "অ্যাডমিন",
    moderator: "মডারেটর",
    gate: "গেট কর্মী",
  } satisfies Record<StaffRole, string>,
  errors: {
    ACCOUNT_LOCKED: "অনেকবার ভুল হয়েছে। {time} পরে আবার চেষ্টা করুন।",
    CODE_INCORRECT: "কোডটি ভুল অথবা মেয়াদ শেষ। আবার দেখে লিখুন।",
    CREDENTIALS_INCORRECT: "লগ ইনের তথ্য অথবা পাসওয়ার্ড সঠিক নয়।",
    FORBIDDEN: "এই কাজটি করার অনুমতি আপনার নেই।",
    INTERNAL_ERROR: "আমাদের দিকে একটি সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।",
    NOT_FOUND: "যা খুঁজছেন তা পাওয়া যায়নি।",
    TOO_MANY_REQUESTS: "অল্প সময়ে অনেকবার চেষ্টা হয়েছে। {time} পরে আবার চেষ্টা করুন।",
    UNAUTHENTICATED: "এগিয়ে যেতে আগে লগ ইন করুন।",
    VALIDATION_FAILED: "কিছু তথ্য সঠিক নয়। দেখে আবার চেষ্টা করুন।",
  } satisfies Record<ErrorCode, string>,
};

export type Messages = typeof bn;
