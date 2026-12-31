import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDuration,
  formatHour,
  formatNumber,
  formatTaka,
  formatTime,
  fromDateTimeInput,
  toDateTimeInput,
  toLocaleDigits,
} from "../src/index.js";

const takaToPaisa = (taka: number) => taka * 100;

describe("numbers and money", () => {
  it("groups in lakh and crore in both languages", () => {
    expect(formatNumber(1234567, "bn")).toBe("১২,৩৪,৫৬৭");
    expect(formatNumber(1234567, "en")).toBe("12,34,567");
  });

  it("turns stored paisa into taka", () => {
    const tenTakaInPaisa = 1000;
    expect(formatTaka(tenTakaInPaisa, "bn")).toBe("৳১০");
  });

  it("groups large taka amounts in lakh", () => {
    expect(formatTaka(takaToPaisa(150_050), "bn")).toBe("৳১,৫০,০৫০");
    expect(formatTaka(takaToPaisa(150_050), "en")).toBe("৳1,50,050");
  });

  it("shows decimals only when there is part of a taka", () => {
    expect(formatTaka(takaToPaisa(1500), "bn")).toBe("৳১,৫০০");
    expect(formatTaka(takaToPaisa(1500.5), "bn")).toBe("৳১,৫০০.৫০");
  });

  it("changes digits without grouping phone numbers", () => {
    expect(toLocaleDigits("+8801711223344", "bn")).toBe("+৮৮০১৭১১২২৩৩৪৪");
  });
});

describe("formatDuration", () => {
  it.each([
    [5, "0:05", "০:০৫"],
    [65, "1:05", "১:০৫"],
    [86_400, "24:00:00", "২৪:০০:০০"],
  ])("writes %i seconds as %s", (seconds, english, bangla) => {
    expect(formatDuration(seconds, "en")).toBe(english);
    expect(formatDuration(seconds, "bn")).toBe(bangla);
  });
});

describe("dates and times", () => {
  it("uses the date in Dhaka, not in UTC", () => {
    const afterMidnightInDhaka = new Date("2026-12-31T19:30:00Z");
    expect(formatDate(afterMidnightInDhaka, "bn")).toBe("শুক্রবার, ১ জানুয়ারি, ২০২৭");
    expect(formatDate(afterMidnightInDhaka, "en")).toBe("Friday, 1 January 2027");
  });

  it.each([
    ["2026-12-31T18:00:00Z", "রাত ১২:০০", "12:00 AM"],
    ["2026-12-31T23:15:00Z", "ভোর ৫:১৫", "5:15 AM"],
    ["2026-12-31T04:00:00Z", "সকাল ১০:০০", "10:00 AM"],
    ["2026-12-31T06:00:00Z", "দুপুর ১২:০০", "12:00 PM"],
    ["2026-12-31T10:30:00Z", "বিকাল ৪:৩০", "4:30 PM"],
    ["2026-12-31T13:00:00Z", "সন্ধ্যা ৭:০০", "7:00 PM"],
    ["2026-12-31T15:05:00Z", "রাত ৯:০৫", "9:05 PM"],
  ])("writes %s as %s and %s", (instant, bangla, english) => {
    expect(formatTime(new Date(instant), "bn")).toBe(bangla);
    expect(formatTime(new Date(instant), "en")).toBe(english);
  });
});

describe("date and time boxes", () => {
  it("shows Dhaka time, also just after midnight", () => {
    expect(toDateTimeInput(new Date("2027-01-19T18:05:00Z"))).toBe("2027-01-20T00:05");
  });

  it("reads back the same moment", () => {
    const moment = new Date("2027-01-20T11:30:00Z");
    expect(new Date(fromDateTimeInput(toDateTimeInput(moment)))).toEqual(moment);
  });
});

describe("formatHour", () => {
  it.each([
    [0, "12 AM", "রাত ১২টা"],
    [10, "10 AM", "সকাল ১০টা"],
    [12, "12 PM", "দুপুর ১২টা"],
    [23, "11 PM", "রাত ১১টা"],
  ])("writes hour %i as %s", (hour, english, bangla) => {
    expect(formatHour(hour, "en")).toBe(english);
    expect(formatHour(hour, "bn")).toBe(bangla);
  });
});
