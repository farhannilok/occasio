import type { Messages } from "./bn.js";

export const en: Messages = {
  common: {
    cancel: "Cancel",
    close: "Close",
    continue: "Continue",
    loading: "Loading…",
    logIn: "Log in",
    logOut: "Log out",
    save: "Save",
    switchLanguage: "বাংলা",
    tryAgain: "Try again",
  },
  countdown: {
    days: "days",
    hours: "hours",
    minutes: "minutes",
    seconds: "seconds",
  },
  roles: {
    owner: "Owner",
    admin: "Admin",
    moderator: "Moderator",
    gate: "Gate staff",
  },
  errors: {
    ACCOUNT_LOCKED: "Too many wrong attempts. Try again in {time}.",
    CODE_INCORRECT: "That code is wrong or has expired. Check it and try again.",
    CREDENTIALS_INCORRECT: "The login details or password are not correct.",
    FORBIDDEN: "You do not have permission to do this.",
    INTERNAL_ERROR: "Something went wrong on our side. Please try again shortly.",
    NOT_FOUND: "We could not find what you are looking for.",
    ORGANIZATION_UNAVAILABLE: "Nothing is available at this address. Please check it again.",
    TOO_MANY_REQUESTS: "Too many tries in a short time. Try again in {time}.",
    UNAUTHENTICATED: "Please log in to continue.",
    VALIDATION_FAILED: "Some details are not right. Please check them and try again.",
  },
};
