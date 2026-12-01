import type { Category, Notification, Preferences, User } from '../notifications/types.js';

const CATEGORIES: Category[] = ['mention', 'comment', 'deploy', 'billing', 'digest'];
const PROJECTS = ['checkout', 'search', 'mobile-app', 'billing-portal', 'docs-site', 'data-export'];
const PEOPLE = ['Amara', 'Bilal', 'Chen', 'Dafydd', 'Esme', 'Farah', 'Gareth', 'Hana'];

export const SEED_ANCHOR = Date.parse('2026-11-02T09:00:00.000Z');
export const NOTIFICATIONS_PER_USER = 40;

/** Small deterministic PRNG so every learner gets the same data. */
function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const users: User[] = PEOPLE.map((name, index) => ({
  id: `u${String(index + 1).padStart(3, '0')}`,
  name,
  timeZone: index % 2 === 0 ? 'Europe/London' : 'Europe/Berlin',
}));

export const preferences: Record<string, Preferences> = Object.fromEntries(
  users.map((user, index) => [
    user.id,
    { mutedCategories: index === 2 ? ['digest'] : [], timeZone: user.timeZone },
  ]),
);

function messageFor(category: Category, actor: string, project: string) {
  switch (category) {
    case 'mention':
      return { title: `${actor} mentioned you in ${project}`, body: `${actor} wrote: "Could you take a look at the failing check on ${project} before the release review? The flaky retry test looks related to the queue timeout change."` };
    case 'comment':
      return { title: `New comment on ${project}`, body: `${actor} replied to your review on ${project}: "Agreed on the naming. I have pushed a follow-up commit that moves the validation into the service layer and adds two tests."` };
    case 'deploy':
      return { title: `${project} deployed to staging`, body: `Build for ${project} finished and was deployed to staging by ${actor}. Smoke tests passed; the release checklist is waiting for sign-off from the on-call engineer.` };
    case 'billing':
      return { title: `Usage report for ${project}`, body: `Monthly usage for ${project} is at 78% of the plan limit. ${actor} set an alert at 90%; no action is needed unless the export jobs keep growing at the current rate.` };
    default:
      return { title: `Weekly digest: ${project}`, body: `This week on ${project}: 14 pull requests merged, 3 incidents closed and 2 new contributors. ${actor} highlighted the improved build cache as the biggest time saver.` };
  }
}

export function createSeedNotifications(): Notification[] {
  const random = mulberry32(5005);
  const notifications: Notification[] = [];
  for (const user of users) {
    for (let index = 0; index < NOTIFICATIONS_PER_USER; index += 1) {
      const category = CATEGORIES[Math.floor(random() * CATEGORIES.length)];
      const actor = PEOPLE[Math.floor(random() * PEOPLE.length)];
      const project = PROJECTS[Math.floor(random() * PROJECTS.length)];
      const minutesAgo = index * 37 + Math.floor(random() * 30);
      notifications.push({
        id: `${user.id}-n${String(index + 1).padStart(3, '0')}`,
        userId: user.id,
        category,
        ...messageFor(category, actor, project),
        link: `/projects/${project}/activity`,
        createdAt: new Date(SEED_ANCHOR - minutesAgo * 60_000).toISOString(),
        read: index >= 6 && random() > 0.25,
      });
    }
  }
  return notifications;
}
