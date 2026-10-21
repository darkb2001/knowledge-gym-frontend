import bank from "@/content/english/ielts-foundation.json";

export type Bilingual = { vi: string; en: string };
export type IeltsWord = { term: string; meaning: string; example: string; note: string };
export type IeltsQuestion = { id: string; stem: string; options: string[]; correct: number; explanation: Bilingual };
export type IeltsLesson = { id: string; kind: "vocabulary" | "grammar"; title: Bilingual; level: "A2–B1" | "B1–B2" | "B2–C1"; minutes: number; goal: Bilingual; rule: Bilingual; examples: string[]; words: IeltsWord[]; questions: IeltsQuestion[] };
export const IELTS_LESSONS = bank as IeltsLesson[];
export type IeltsAnswers = Record<string, number>;
export function questionsFor(lesson: IeltsLesson): IeltsQuestion[] {
  if (lesson.kind === "grammar") return lesson.questions;
  return lesson.words.map((word, index) => {
    const correct = index % 4;
    const distractors = [1, 3, 5].map(offset => lesson.words[(index + offset) % lesson.words.length].meaning);
    const options = [...distractors]; options.splice(correct, 0, word.meaning);
    return { id: `${lesson.id}-q${index + 1}`, stem: `In this context, what does “${word.term}” mean?\n${word.example}`, options, correct, explanation: { vi: `${word.term}: ${word.meaning}. ${word.note}`, en: `${word.example} Usage: ${word.note}` } };
  });
}
export function evaluateIelts(questions: IeltsQuestion[], answers: IeltsAnswers) {
  const wrong = questions.filter(q => answers[q.id] !== q.correct);
  return { total: questions.length, correct: questions.length - wrong.length, wrong };
}
export function filterIeltsLessons(kind: string, level: string, query: string) {
  const normalize = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").toLowerCase();
  return IELTS_LESSONS.filter(lesson => (kind === "all" || lesson.kind === kind) && (level === "all" || lesson.level === level) && normalize([lesson.title.vi, lesson.title.en, ...lesson.words.flatMap(w => [w.term, w.meaning])].join(" ")).includes(normalize(query.trim())));
}
export const IELTS_WORD_COUNT = IELTS_LESSONS.reduce((n, l) => n + l.words.length, 0);
export const IELTS_QUESTION_COUNT = IELTS_LESSONS.reduce((n, l) => n + questionsFor(l).length, 0);
