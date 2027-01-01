import { describe, expect, it } from "vitest";
import {
  addDays,
  currentPlanWeek,
  formatDateLong,
  formatWeekRange,
  isDateKey,
  mondayOf,
  nextExamInfo,
  planStartFor,
  planWeekCount,
  planWeekRange,
  todayKey,
  upcomingExamDates,
  weeksLeft,
} from "./exam-date";

describe("datum", () => {
  it("känner igen giltiga datum", () => {
    expect(isDateKey("2027-04-10")).toBe(true);
    expect(isDateKey("2027-02-30")).toBe(false);
    expect(isDateKey("10/4/2027")).toBe(false);
    expect(isDateKey(20270410)).toBe(false);
  });

  it("hittar måndagen i veckan", () => {
    expect(mondayOf("2026-11-06")).toBe("2026-11-02"); // fredag
    expect(mondayOf("2026-11-02")).toBe("2026-11-02"); // måndag
    expect(mondayOf("2026-11-08")).toBe("2026-11-02"); // söndag
    expect(mondayOf("2027-01-01")).toBe("2026-12-28"); // över årsskiftet
  });

  it("påverkas inte av sommartid", () => {
    // Sommartiden slutar 25 okt 2026 och börjar 28 mars 2027 i Sverige.
    expect(addDays("2026-10-24", 1)).toBe("2026-10-25");
    expect(mondayOf("2027-03-29")).toBe("2027-03-29");
    expect(addDays("2027-03-27", 7)).toBe("2027-04-03");
  });

  it("ger dagens datum i lokal kalender", () => {
    expect(todayKey(new Date(2026, 10, 6, 23, 30))).toBe("2026-11-06");
  });
});

describe("planens kalender", () => {
  const exam = "2027-04-10"; // lördag

  it("startar den här veckan när provet är inom 16 veckor", () => {
    expect(planStartFor(exam, "2027-01-20")).toBe("2027-01-18");
    expect(planWeekCount("2027-01-18", exam)).toBe(12);
  });

  it("täcker de sista 16 veckorna när provet ligger längre bort", () => {
    const start = planStartFor(exam, "2026-11-06");
    expect(start).toBe("2026-12-21");
    expect(planWeekCount(start, exam)).toBe(16);
    expect(currentPlanWeek(start, exam, "2026-11-06")).toBe(0);
  });

  it("räknar den här veckan och provveckan", () => {
    expect(planWeekCount("2027-04-05", exam)).toBe(1);
    expect(planWeekCount("2027-03-29", exam)).toBe(2);
  });

  it("vet vilken vecka i planen dagens datum ligger i", () => {
    const start = "2027-01-18";
    expect(currentPlanWeek(start, exam, "2027-01-18")).toBe(1);
    expect(currentPlanWeek(start, exam, "2027-01-24")).toBe(1); // söndag samma vecka
    expect(currentPlanWeek(start, exam, "2027-01-25")).toBe(2);
    expect(currentPlanWeek(start, exam, "2027-04-10")).toBe(12);
    expect(currentPlanWeek(start, exam, "2027-05-01")).toBe(12); // efter provet
  });

  it("räknar veckor kvar till provet", () => {
    expect(weeksLeft(exam, "2027-04-10")).toBe(1);
    expect(weeksLeft(exam, "2027-04-05")).toBe(1);
    expect(weeksLeft(exam, "2027-04-04")).toBe(2);
    expect(weeksLeft(exam, "2027-04-11")).toBe(0);
  });

  it("ger måndag–söndag för en vecka i planen", () => {
    expect(planWeekRange("2027-01-18", 3)).toEqual({ start: "2027-02-01", end: "2027-02-07" });
  });
});

describe("format och provtillfällen", () => {
  it("skriver datum på svenska", () => {
    expect(formatDateLong("2027-04-10")).toBe("10 april 2027");
    expect(formatWeekRange({ start: "2026-11-09", end: "2026-11-15" })).toBe("9–15 nov");
    expect(formatWeekRange({ start: "2026-11-30", end: "2026-12-06" })).toBe("30 nov–6 dec");
  });

  it("visar bara kommande prov, provdagen inräknad", () => {
    expect(upcomingExamDates("2027-04-10").map((e) => e.date)).toContain("2027-04-10");
    expect(upcomingExamDates("2027-04-11").map((e) => e.date)).not.toContain("2027-04-10");
  });
});

describe("nästa prov och anmälan", () => {
  const at = (y: number, m: number, d: number, h = 12, min = 0) =>
    nextExamInfo(new Date(y, m - 1, d, h, min));
  const opens = "Anmälan till vårprovet öppnar 7 januari kl. 08.00.";
  const open = "Anmälan till vårprovet är öppen till och med 14 januari kl. 23.59.";

  it("visar när anmälan öppnar", () => {
    expect(at(2027, 1, 1)).toEqual({ countdown: "99 dagar till provet", registration: opens });
    expect(at(2027, 1, 6, 23, 59)?.registration).toBe(opens);
  });

  it("öppnar klockan 08.00 på öppningsdagen", () => {
    expect(at(2027, 1, 7, 7, 59)?.registration).toBe(opens);
    expect(at(2027, 1, 7, 8, 0)?.registration).toBe(open);
  });

  it("är öppen hela sista dagen och tyst dagen efter", () => {
    expect(at(2027, 1, 14, 23, 59)?.registration).toBe(open);
    expect(at(2027, 1, 15, 0, 0)).toEqual({ countdown: "85 dagar till provet", registration: null });
  });

  it("räknar ned till provdagen", () => {
    expect(at(2027, 4, 9)?.countdown).toBe("1 dag till provet");
    expect(at(2027, 4, 10, 23, 59)).toEqual({ countdown: "Provet är i dag", registration: null });
  });

  it("går vidare till höstprovet dagen efter", () => {
    expect(at(2027, 4, 11)).toEqual({
      countdown: "196 dagar till provet",
      registration: "Anmälan till höstprovet öppnar 17 augusti.",
    });
  });

  it("visar höstens anmälan utan klockslag", () => {
    const autumnOpen = "Anmälan till höstprovet är öppen till och med 24 augusti.";
    expect(at(2027, 8, 17, 0, 0)?.registration).toBe(autumnOpen);
    expect(at(2027, 8, 24, 23, 59)?.registration).toBe(autumnOpen);
    expect(at(2027, 8, 25)?.registration).toBeNull();
  });

  it("ger inget efter det sista provet", () => {
    expect(at(2027, 10, 25)).toBeNull();
  });
});
