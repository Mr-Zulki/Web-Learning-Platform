import { CURRICULUM } from "../../apps/web/src/content";

export const FIXED_TIMESTAMP = "2024-06-01T12:00:00.000Z";
export const FIXED_DATE = new Date(FIXED_TIMESTAMP);

const DB_KEY = "codecraft.db.v1";
const HASH_SALT = "codecraft.local.v1";

function weakHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

function todayKey(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function generateSarahDemoDatabase(referenceDate = FIXED_DATE) {
  const pattern = [0, 2, 3, 5, 0, 1, 6, 3, 7, 12, 6, 2, 0, 4, 8, 14, 11, 7, 3, 2, 0, 4, 9, 15, 18, 5, 9, 15];
  const activity: Record<string, number> = {};
  pattern.forEach((count, index) => {
    const date = new Date(referenceDate);
    date.setDate(referenceDate.getDate() - (pattern.length - 1 - index));
    activity[todayKey(date)] = count;
  });

  const solved: Record<string, number> = {};
  const completed: Record<string, string> = {};
  CURRICULUM.slice(0, 3).forEach((module, moduleIndex) => {
    module.challenges.forEach((challenge, challengeIndex) => {
      solved[challenge.id] = challenge.assertions.length;
      const date = new Date(referenceDate);
      date.setDate(date.getDate() - (8 - moduleIndex * 2 - Math.min(challengeIndex, 1)));
      completed[challenge.id] = date.toISOString();
    });
  });

  const firstOfModule4 = CURRICULUM[3].challenges[0];
  const secondOfModule4 = CURRICULUM[3].challenges[1];
  solved[firstOfModule4.id] = firstOfModule4.assertions.length;
  completed[firstOfModule4.id] = new Date(referenceDate.getTime() - 1000 * 60 * 90).toISOString();
  solved[secondOfModule4.id] = 2;

  const sarahUser = {
    id: "demo-sarah",
    name: "Sarah M.",
    email: "sarah@codecraft.dev",
    plan: "pro",
    createdAt: new Date(referenceDate.getTime() - 1000 * 60 * 60 * 24 * 9).toISOString(),
    isGuest: false,
    passwordHash: weakHash(`${HASH_SALT}:codecraft`),
    progress: {
      solved,
      completed,
      runs: 52,
      seconds: 3.2 * 3600,
      activity,
      streakBest: 7,
    },
  };

  return {
    users: [sarahUser],
    sessionId: "demo-sarah",
  };
}

export const SARAH_DEMO_DATABASE = generateSarahDemoDatabase();

export const UNAUTHENTICATED_DATABASE = {
  users: [SARAH_DEMO_DATABASE.users[0]],
  sessionId: null,
};

export { DB_KEY };
