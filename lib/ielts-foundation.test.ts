import { describe, expect, it } from "vitest";
import { IELTS_LESSONS, IELTS_QUESTION_COUNT, IELTS_WORD_COUNT, evaluateIelts, filterIeltsLessons, questionsFor } from "./ielts-foundation";

describe("original IELTS language foundations", () => {
  it("reports the actual authored inventory, not the source website's advertised totals", () => {
    expect(IELTS_LESSONS).toHaveLength(12);
    expect(IELTS_WORD_COUNT).toBe(48);
    expect(IELTS_QUESTION_COUNT).toBe(72);
    expect(new Set(IELTS_LESSONS.map(l => l.id)).size).toBe(12);
    expect(IELTS_LESSONS.filter(l => l.kind === "grammar")).toHaveLength(6);
    expect(IELTS_LESSONS.filter(l => l.kind === "vocabulary")).toHaveLength(6);
  });
  it.each(IELTS_LESSONS)("has complete bilingual context and unambiguous keys for $id", lesson => {
    for (const value of [lesson.title, lesson.goal, lesson.rule]) {
      expect(value.vi.length).toBeGreaterThan(10);
      expect(value.en.length).toBeGreaterThan(10);
    }
    expect(lesson.minutes).toBeGreaterThan(0);
    expect(lesson.examples.length).toBeGreaterThan(0);
    const questions = questionsFor(lesson);
    expect(questions.length).toBe(lesson.kind === "vocabulary" ? 8 : 4);
    for (const q of questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(q.correct).toBeLessThan(4);
      expect(q.explanation.vi.length).toBeGreaterThan(20);
      expect(q.explanation.en.length).toBeGreaterThan(20);
    }
    expect(questionsFor(lesson)).toEqual(questions);
    for (const [index, word] of lesson.words.entries()) {
      expect(word.example.length).toBeGreaterThan(35);
      expect(word.note.length).toBeGreaterThan(15);
      expect(questions[index].options[questions[index].correct]).toBe(word.meaning);
    }
  });
  it("uses globally unique question identifiers", () => {
    const ids = IELTS_LESSONS.flatMap(l => questionsFor(l).map(q => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("combines category, level and accent-insensitive topic/phrase search", () => {
    expect(filterIeltsLessons("all", "all", "moi truong").map(l => l.id)).toEqual(["ielts-environment"]);
    expect(filterIeltsLessons("vocabulary", "B1–B2", "renewable").map(l => l.id)).toEqual(["ielts-environment"]);
    expect(filterIeltsLessons("grammar", "all", "renewable")).toEqual([]);
    expect(filterIeltsLessons("all", "A2–B1", "")).toHaveLength(4);
    expect(filterIeltsLessons("all", "all", "no-such-phrase")).toEqual([]);
  });
  it("marks unanswered questions as wrong and never mutates a round", () => {
    const questions = questionsFor(IELTS_LESSONS[0]);
    const snapshot = JSON.stringify(questions);
    expect(evaluateIelts(questions, {})).toMatchObject({ correct: 0, total: 8 });
    const answers = Object.fromEntries(questions.map(q => [q.id, q.correct]));
    expect(evaluateIelts(questions, answers)).toEqual({ correct: 8, total: 8, wrong: [] });
    answers[questions[0].id] = (questions[0].correct + 1) % 4;
    expect(evaluateIelts(questions, answers).wrong.map(q => q.id)).toEqual([questions[0].id]);
    expect(JSON.stringify(questions)).toBe(snapshot);
  });
});
