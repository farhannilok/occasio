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
  home: {
    welcome: "স্বাগতম",
    introduction: "আমাদের আয়োজনগুলো দেখুন, অনলাইনে নিবন্ধন করুন এবং প্রবেশপত্র সংগ্রহ করুন।",
    events: "আয়োজনসমূহ",
    noEvents: "এই মুহূর্তে কোনো আয়োজন নেই",
    noEventsHint: "নতুন আয়োজন যুক্ত হলে এখানেই দেখতে পাবেন।",
    contact: "যোগাযোগ",
    poweredBy: "আয়োজন পরিচালনায়",
  },
  event: {
    registrationOpen: "নিবন্ধন চলছে",
    registrationClosed: "নিবন্ধন বন্ধ হয়েছে",
    ended: "আয়োজন শেষ হয়েছে",
    closesIn: "নিবন্ধনের সময় বাকি",
    lastMoment: "নিবন্ধনের শেষ সময়",
    about: "বিস্তারিত",
    tickets: "টিকিট",
    free: "বিনামূল্যে",
  },
  login: {
    title: "লগ ইন করুন",
    introduction: "আপনার মোবাইল নম্বরে একটি কোড পাঠানো হবে। আলাদা করে অ্যাকাউন্ট খোলার প্রয়োজন নেই।",
    identifier: "মোবাইল নম্বর",
    identifierHint: "আগে যাচাই করা ইমেইল দিয়েও লগ ইন করতে পারবেন।",
    identifierInvalid: "অনুগ্রহ করে সঠিক মোবাইল নম্বর অথবা ইমেইল লিখুন।",
    sendCode: "কোড পাঠান",
    codeTitle: "কোডটি লিখুন",
    codeSentTo: "{identifier} এ পাঠানো ৬ সংখ্যার কোডটি লিখুন।",
    code: "৬ সংখ্যার কোড",
    demoNotice: "এটি ডেমো, তাই কোনো SMS পাঠানো হয়নি। আপনার কোড:",
    sendAgain: "আবার কোড পাঠান",
    sendAgainIn: "{time} পরে আবার কোড পাঠাতে পারবেন",
    changeIdentifier: "নম্বর পরিবর্তন করুন",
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
    ACCOUNT_LOCKED:
      "একাধিকবার ভুল চেষ্টা করার কারণে আপনার অ্যাকাউন্ট সাময়িকভাবে লক করা হয়েছে। {time} পরে আবার চেষ্টা করুন।",
    CODE_INCORRECT: "কোডটি সঠিক নয় অথবা এর মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
    CREDENTIALS_INCORRECT: "মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।",
    EVENT_NEEDS_TICKET: "প্রকাশ করার আগে অনুগ্রহ করে অন্তত একটি সক্রিয় টিকিট যোগ করুন।",
    FORBIDDEN: "এই কাজটি করার জন্য আপনার প্রয়োজনীয় অনুমতি নেই।",
    INTERNAL_ERROR: "দুঃখিত, আমাদের সিস্টেমে একটি সমস্যা হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
    NOT_FOUND: "আপনার খোঁজা তথ্যটি পাওয়া যায়নি।",
    ORGANIZATION_UNAVAILABLE: "এই ঠিকানায় কোনো আয়োজন পাওয়া যায়নি। অনুগ্রহ করে ঠিকানাটি যাচাই করুন।",
    SLUG_TAKEN: "এই ঠিকানাটি ইতোমধ্যে ব্যবহৃত হচ্ছে। অনুগ্রহ করে অন্য একটি ঠিকানা দিন।",
    TOO_MANY_REQUESTS: "অল্প সময়ের মধ্যে অনেকবার চেষ্টা করা হয়েছে। {time} পরে আবার চেষ্টা করুন।",
    UNAUTHENTICATED: "চালিয়ে যেতে অনুগ্রহ করে প্রথমে লগ ইন করুন।",
    VALIDATION_FAILED: "প্রদত্ত কিছু তথ্য সঠিক নয়। অনুগ্রহ করে তথ্যগুলো যাচাই করে আবার চেষ্টা করুন।",
  } satisfies Record<ErrorCode, string>,
};

export type Messages = typeof bn;
