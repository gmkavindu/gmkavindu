#!/usr/bin/env node
/**
 * Profile README generator — zero third-party dependencies or external SVG services.
 *
 * Pulls live data from GitHub's official GraphQL + REST APIs (with automatic token
 * fallback and public REST fallback so the pipeline never crashes) and renders:
 *   header, footer, divider, social pills, about/workstation card, tech marquee + bento stack,
 *   stats, languages donut, streak, trophies, activity pulse, 3D city, snake, featured projects, quote
 * then updates marked sections in README.md.
 *
 * Output is deterministic so commits only occur when GitHub data changes.
 * Requires Node 18+ (global fetch).
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import {
  TITLE_ICONS,
  calendarStats,
  renderAbout,
  renderActivity,
  renderCity,
  renderDivider,
  renderFooter,
  renderHeader,
  renderLanguages,
  renderMarquee,
  renderProjects,
  renderQuote,
  renderSnake,
  renderSocial,
  renderStack,
  renderStats,
  renderStreak,
  renderTitleIcon,
  renderTrophies,
} from './svg.mjs';

/* ───────────────────────────── CONFIG ───────────────────────────── */

export const CONFIG = {
  name: 'Kavindu Mihiran',
  role: 'Full Stack Developer & AI Enthusiast',
  title: 'Full Stack Developer · AI & Cloud Enthusiast',
  badgeTag: 'Undergraduate @ RUSL',
  education: 'Undergraduate · RUSL, Sri Lanka',
  location: 'Sri Lanka',
  website: 'https://gmkavindu.tech',
  statusText: 'Open to Build & Collaborate',
  learning: 'System Design & DevOps',
  funFact: 'console.log() > breakpoints',
  taglines: [
    'Building the future, one commit at a time',
    'Web · AI & ML · Cloud · Mobile',
    'System Design · DevOps · Scalable Apps',
    "I debug with console.log and I'm not ashamed",
  ],
  footer: "Thanks for stopping by — let's build something great together",
  socials: [
    { id: 'portfolio', label: 'gmkavindu.tech', color: '#0891b2', mark: 'W', icon: 'globe' },
    { id: 'linkedin', label: 'LinkedIn', color: '#0a66c2', mark: 'in', icon: 'linkedin' },
    { id: 'stackoverflow', label: 'Stack Overflow', color: '#f48024', mark: 'SO', icon: 'stackoverflow' },
    { id: 'medium', label: 'Medium', color: '#334155', mark: 'M', icon: 'medium' },
    { id: 'x', label: 'X / Twitter', color: '#1e293b', mark: 'X', icon: 'x' },
    { id: 'instagram', label: 'Instagram', color: '#e4405f', mark: 'IG', icon: 'instagram' },
  ],
  stack: {
    Languages: ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C', 'PHP'],
    Frontend: ['React', 'Angular', 'Vue.js', 'React Native', 'Tailwind CSS', 'Bootstrap', 'HTML5', 'CSS3'],
    Backend: ['Node.js', 'Express', 'Django', 'Spring', '.NET'],
    Databases: ['MongoDB', 'PostgreSQL', 'MySQL', 'MariaDB', 'SQLite', 'Firebase'],
    'Cloud & DevOps': ['AWS', 'Azure', 'GCP', 'Docker', 'Nginx', 'Heroku'],
    'AI / ML': ['TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy', 'OpenCV'],
    Tools: ['Git', 'Linux', 'Bash', 'Figma', 'Postman', 'Jest', 'Arduino', 'Photoshop'],
  },
  recentRepoCount: 6,
  recentActivityCount: 8,
  topLanguageCount: 6,
  excludeLanguages: [],
  excludeRepos: [],
};

const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  PHP: '#4F5D95',
  HTML: '#e34c26',
  CSS: '#563d7c',
  'Jupyter Notebook': '#DA5B0B',
  'C++': '#f34b7d',
  C: '#555555',
  Shell: '#89e051',
};

/* ───────────────────────────── HELPERS ───────────────────────────── */

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const getTokens = () =>
  [...new Set([process.env.PROFILE_TOKEN, process.env.GH_TOKEN, process.env.GITHUB_TOKEN].map((t) => t?.trim()).filter(Boolean))];

function makeHeaders(token) {
  const h = {
    'User-Agent': 'profile-readme-generator',
    Accept: 'application/vnd.github+json',
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

/* ───────────────────────────── RESILIENT HTTP / API ───────────────────────────── */

async function request(url, init = {}, attempts = 4) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
      if (res.status === 401 || res.status === 403) {
        const text = await res.text();
        const err = new Error(`HTTP ${res.status}: ${text}`);
        err.status = res.status;
        throw err;
      }
      if (res.status >= 500 || res.status === 429) throw new Error(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (err.status === 401 || err.status === 403) throw err;
      if (i < attempts - 1) await sleep(800 * 2 ** i + Math.floor(Math.random() * 250));
    }
  }
  throw lastErr;
}

async function gqlWithToken(token, query, variables = {}) {
  const json = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: { ...makeHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (json.errors?.length) {
    if (!json.data?.user) throw new Error(`GraphQL: ${json.errors.map((e) => e.message).join('; ')}`);
    console.warn(`GraphQL partial warning: ${json.errors.map((e) => e.message).join('; ')}`);
  }
  return json.data;
}

const rest = (path, token) => request(`https://api.github.com${path}`, { headers: makeHeaders(token) });

const DAY_FIELDS = 'date contributionCount contributionLevel weekday';

async function fetchAvatarDataUri(avatarUrl) {
  if (!avatarUrl) return null;
  try {
    const url = `${avatarUrl}${avatarUrl.includes('?') ? '&' : '?'}s=264`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (res.ok) {
      const type = res.headers.get('content-type') || 'image/png';
      return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
    }
  } catch (err) {
    console.warn('Could not fetch avatar:', err.message);
  }
  return null;
}

async function fetchGraphQLData(login, token) {
  // 1. Profile + last-12-months calendar + recent contribution details
  const base = (
    await gqlWithToken(
      token,
      `query($login:String!){
        user(login:$login){
          login name createdAt avatarUrl location bio websiteUrl twitterUsername
          followers{totalCount} following{totalCount}
          pullRequests{totalCount} issues{totalCount}
          repositoriesContributedTo(first:1, contributionTypes:[COMMIT,PULL_REQUEST,ISSUE,REPOSITORY]){totalCount}
          pinnedItems(first:6, types:REPOSITORY){
            nodes{ ... on Repository { name } }
          }
          contributionsCollection{
            contributionCalendar{ totalContributions weeks{ contributionDays{ ${DAY_FIELDS} } } }
            commitContributionsByRepository(maxRepositories:10){
              repository{ nameWithOwner url isPrivate }
              contributions(first:1){ totalCount nodes{ occurredAt } }
            }
            pullRequestContributions(first:8, orderBy:{direction:DESC}){
              nodes{ occurredAt pullRequest{ title url state repository{ nameWithOwner isPrivate } } }
            }
            issueContributions(first:6, orderBy:{direction:DESC}){
              nodes{ occurredAt issue{ title url state repository{ nameWithOwner isPrivate } } }
            }
            repositoryContributions(first:6, orderBy:{direction:DESC}){
              nodes{ occurredAt repository{ nameWithOwner url isPrivate } }
            }
          }
        }
      }`,
      { login },
    )
  ).user;
  if (!base) throw new Error(`User "${login}" not found`);

  const pinnedSet = new Set((base.pinnedItems?.nodes || []).map((n) => n?.name).filter(Boolean));

  // 2. All public, non-fork repos (paginated)
  const repos = [];
  let cursor = null;
  do {
    const page = (
      await gqlWithToken(
        token,
        `query($login:String!,$cursor:String){
          user(login:$login){
            repositories(first:100, after:$cursor, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC,
                         orderBy:{field:PUSHED_AT, direction:DESC}){
              pageInfo{hasNextPage endCursor}
              nodes{
                name description url stargazerCount forkCount isArchived pushedAt
                primaryLanguage{name color}
                languages(first:12, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{name color} } }
              }
            }
          }
        }`,
        { login, cursor },
      )
    ).user.repositories;
    repos.push(...(page.nodes || []).filter(Boolean).map((r) => ({ ...r, isPinned: pinnedSet.has(r.name) })));
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);

  // 3. Year-by-year contributions since account creation (all-time streaks + totals)
  const now = new Date();
  const startYear = new Date(base.createdAt).getUTCFullYear();
  const aliases = [];
  for (let y = startYear; y <= now.getUTCFullYear(); y++) {
    const from = `${y}-01-01T00:00:00Z`;
    const endOfYear = new Date(Date.UTC(y, 11, 31, 23, 59, 59));
    const to = (endOfYear > now ? now : endOfYear).toISOString().replace(/\.\d+Z$/, 'Z');
    aliases.push(
      `y${y}: contributionsCollection(from:"${from}", to:"${to}"){
        totalCommitContributions
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
      }`,
    );
  }

  let commits = 0;
  let totalContributions = base.contributionsCollection.contributionCalendar.totalContributions;
  const dayMap = new Map();
  try {
    const years = (await gqlWithToken(token, `query($login:String!){ user(login:$login){ ${aliases.join('\n')} } }`, { login })).user;
    totalContributions = 0;
    for (const y of Object.values(years || {})) {
      if (!y) continue;
      commits += y.totalCommitContributions || 0;
      totalContributions += y.contributionCalendar?.totalContributions || 0;
      for (const w of y.contributionCalendar?.weeks || [])
        for (const d of w?.contributionDays || []) if (d) dayMap.set(d.date, d.contributionCount);
    }
  } catch (err) {
    console.warn('Yearly contributions fallback to last 12 months:', err.message);
    for (const w of base.contributionsCollection?.contributionCalendar?.weeks || [])
      for (const d of w?.contributionDays || []) if (d) dayMap.set(d.date, d.contributionCount);
  }
  const days = [...dayMap.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));

  // 4. Recent public events
  let events = [];
  try {
    events = await rest(`/users/${login}/events/public?per_page=50`, token);
  } catch (err) {
    console.warn('Could not fetch events:', err.message);
  }

  const avatar = await fetchAvatarDataUri(base.avatarUrl);

  return {
    avatar,
    login: base.login,
    name: base.name,
    location: base.location,
    bio: base.bio,
    websiteUrl: base.websiteUrl,
    twitterUsername: base.twitterUsername,
    createdAt: base.createdAt,
    followers: base.followers.totalCount,
    following: base.following.totalCount,
    prs: base.pullRequests.totalCount,
    issues: base.issues.totalCount,
    contributedTo: base.repositoriesContributedTo.totalCount,
    repos,
    commits,
    totalContributions,
    days,
    calendar: base.contributionsCollection.contributionCalendar,
    contributionsCollection: base.contributionsCollection,
    events,
  };
}

function emptyCalendar(anchorIso) {
  const end = new Date(`${anchorIso.slice(0, 10)}T00:00:00Z`);
  const weeks = [];
  const cursor = new Date(end);
  cursor.setUTCDate(cursor.getUTCDate() - 52 * 7 - cursor.getUTCDay());
  while (cursor <= end) {
    const contributionDays = [];
    for (let wd = 0; wd < 7 && cursor <= end; wd++) {
      contributionDays.push({
        date: cursor.toISOString().slice(0, 10),
        contributionCount: 0,
        contributionLevel: 'NONE',
        weekday: wd,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ contributionDays });
  }
  return { totalContributions: 0, weeks };
}

const LEVEL_NAMES = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];

function parseContributionHtml(html) {
  const tipCounts = new Map();
  for (const m of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)) {
    const forMatch = m[1].match(/\bfor="([^"]+)"/);
    if (!forMatch) continue;
    const text = m[2].trim();
    const nMatch = text.match(/^([\d,]+)\s+contribution/i);
    tipCounts.set(forMatch[1], nMatch ? Number(nMatch[1].replace(/,/g, '')) : 0);
  }

  const dayItems = [];
  for (const m of html.matchAll(/<td\b([^>]*)>/g)) {
    const attrs = m[1];
    const dateM = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    if (!dateM) continue;
    const lvlM = attrs.match(/\bdata-level="(\d)"/);
    const idM = attrs.match(/\bid="([^"]+)"/);
    const lvl = lvlM ? Number(lvlM[1]) : 0;
    const count = (idM && tipCounts.get(idM[1])) ?? (lvl > 0 ? lvl : 0);
    const weekday = new Date(`${dateM[1]}T00:00:00Z`).getUTCDay();
    dayItems.push({
      date: dateM[1],
      contributionCount: count,
      contributionLevel: LEVEL_NAMES[lvl] || 'NONE',
      weekday,
    });
  }

  dayItems.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const weeks = [];
  let curWeek = [];
  for (const d of dayItems) {
    if (d.weekday === 0 && curWeek.length) {
      weeks.push({ contributionDays: curWeek });
      curWeek = [];
    }
    curWeek.push(d);
  }
  if (curWeek.length) weeks.push({ contributionDays: curWeek });

  const h2 = html.match(/([\d,]+)\s+contributions?\s+in\s+/i);
  const sum = dayItems.reduce((s, d) => s + d.contributionCount, 0);
  const total = h2 ? Number(h2[1].replace(/,/g, '')) : sum;
  return { calendar: { totalContributions: total, weeks }, dayItems, total };
}

async function fetchPublicContributions(login, createdAt) {
  const fetchPage = async (qs = '') => {
    const res = await fetch(`https://github.com/users/${encodeURIComponent(login)}/contributions${qs}`, {
      headers: { 'User-Agent': 'profile-readme-generator' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseContributionHtml(await res.text());
  };

  const recent = await fetchPage();
  const startYear = new Date(createdAt || '2023-01-01').getUTCFullYear();
  const endYear = new Date().getUTCFullYear();
  const dayMap = new Map();
  let totalContributions = 0;

  const yearResults = await Promise.allSettled(
    Array.from({ length: endYear - startYear + 1 }, (_, i) => {
      const y = startYear + i;
      return fetchPage(`?from=${y}-01-01&to=${y}-12-31`);
    }),
  );
  for (const r of yearResults) {
    if (r.status === 'fulfilled') {
      totalContributions += r.value.total;
      for (const d of r.value.dayItems) dayMap.set(d.date, d.contributionCount);
    }
  }
  if (!dayMap.size) {
    totalContributions = recent.total;
    for (const d of recent.dayItems) dayMap.set(d.date, d.contributionCount);
  }
  const days = [...dayMap.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));
  return { calendar: recent.calendar, days, totalContributions };
}

async function fetchRestFallback(login, token) {
  console.warn('Running public REST API fallback (full GraphQL runs automatically in GitHub Actions).');
  let u = null;
  try {
    u = await rest(`/users/${login}`, token);
  } catch (err) {
    console.warn('Could not fetch REST user profile:', err.message);
  }

  let rawRepos = [];
  try {
    rawRepos = await rest(`/users/${login}/repos?per_page=100&sort=pushed`, token);
  } catch (err) {
    console.warn('Could not fetch REST repos, trying search fallback:', err.message);
    try {
      const sr = await rest(`/search/repositories?q=user:${encodeURIComponent(login)}+fork:false&sort=updated&per_page=100`, token);
      rawRepos = sr.items || [];
    } catch (err2) {
      console.warn('Could not fetch search repos:', err2.message);
    }
  }

  const ownRepos = rawRepos.filter((r) => !r.fork);
  const repos = [];
  for (const r of ownRepos) {
    let edges = [];
    if (token) {
      try {
        const langMap = await rest(`/repos/${login}/${r.name}/languages`, token);
        edges = Object.entries(langMap)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12)
          .map(([name, size]) => ({ size, node: { name, color: LANG_COLORS[name] || '#8b949e' } }));
      } catch {
        if (r.language) edges = [{ size: Math.max(1, r.size || 1), node: { name: r.language, color: LANG_COLORS[r.language] || '#8b949e' } }];
      }
    } else if (r.language) {
      edges = [{ size: Math.max(1, r.size || 1), node: { name: r.language, color: LANG_COLORS[r.language] || '#8b949e' } }];
    }
    repos.push({
      name: r.name,
      description: r.description,
      url: r.html_url,
      stargazerCount: r.stargazers_count ?? 0,
      forkCount: r.forks_count ?? 0,
      isArchived: Boolean(r.archived),
      pushedAt: r.pushed_at || r.updated_at || '2024-01-01T00:00:00Z',
      isPinned: false,
      primaryLanguage: r.language ? { name: r.language, color: LANG_COLORS[r.language] || '#8b949e' } : null,
      languages: { edges },
    });
  }

  let events = [];
  try {
    events = await rest(`/users/${login}/events/public?per_page=50`, token);
  } catch (err) {
    console.warn('Could not fetch REST events:', err.message);
  }

  let commits = 0;
  let prs = 0;
  let issues = 0;
  try {
    const [cRes, prRes, issRes] = await Promise.all([
      rest(`/search/commits?q=author:${encodeURIComponent(login)}`, token),
      rest(`/search/issues?q=author:${encodeURIComponent(login)}+type:pr`, token),
      rest(`/search/issues?q=author:${encodeURIComponent(login)}+type:issue`, token),
    ]);
    commits = cRes.total_count ?? 0;
    prs = prRes.total_count ?? 0;
    issues = issRes.total_count ?? 0;
  } catch (err) {
    console.warn('Could not fetch search counts:', err.message);
  }

  const avatarUrl = u?.avatar_url || `https://avatars.githubusercontent.com/${encodeURIComponent(login)}`;
  const createdAt = u?.created_at || '2023-06-22T20:49:44Z';
  const avatar = await fetchAvatarDataUri(avatarUrl);
  let calendar;
  let days;
  let totalContributions = 0;
  try {
    const contrib = await fetchPublicContributions(login, createdAt);
    calendar = contrib.calendar;
    days = contrib.days;
    totalContributions = contrib.totalContributions;
  } catch (err) {
    console.warn('Could not fetch public contributions calendar:', err.message);
    const anchor = repos[0]?.pushedAt || u?.updated_at || createdAt;
    calendar = emptyCalendar(anchor);
    days = calendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })));
  }

  return {
    avatar,
    login: u?.login || login,
    name: u?.name || CONFIG.name,
    location: CONFIG.location,
    bio: u?.bio || '',
    websiteUrl: u?.blog || CONFIG.website,
    twitterUsername: u?.twitter_username || login,
    createdAt,
    followers: u?.followers ?? 0,
    following: u?.following ?? 0,
    prs,
    issues,
    contributedTo: 0,
    repos,
    commits,
    totalContributions,
    days,
    calendar,
    contributionsCollection: null,
    events,
  };
}

async function fetchData(login) {
  const tokens = getTokens();
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    try {
      return await fetchGraphQLData(login, token);
    } catch (err) {
      const hasMore = i < tokens.length - 1;
      console.warn(`Token #${i + 1} GraphQL failed (${err.message})${hasMore ? '; trying fallback token…' : ''}`);
    }
  }
  return fetchRestFallback(login, tokens.at(-1));
}

/* ───────────────────────────── COMPUTATION ───────────────────────────── */

export function computeStreaks(days) {
  let longest = { len: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const d of days) {
    if (d.count > 0) {
      if (run === 0) runStart = d.date;
      run++;
      if (run > longest.len) longest = { len: run, start: runStart, end: d.date };
    } else run = 0;
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  const current = { len: 0, start: null, end: null };
  while (i >= 0 && days[i].count > 0) {
    current.end ??= days[i].date;
    current.start = days[i].date;
    current.len++;
    i--;
  }
  return { current, longest };
}

export function computeLanguages(repos, { exclude = [], skipRepos = [], top = 6 } = {}) {
  const totals = new Map();
  for (const r of repos || []) {
    if (!r || skipRepos.includes(r.name)) continue;
    for (const e of r.languages?.edges || []) {
      if (!e?.node || exclude.includes(e.node.name)) continue;
      const cur = totals.get(e.node.name) ?? { name: e.node.name, color: e.node.color || '#8b949e', size: 0 };
      cur.size += e.size;
      totals.set(e.node.name, cur);
    }
  }
  const all = [...totals.values()].sort((a, b) => b.size - a.size);
  const sum = all.reduce((s, l) => s + l.size, 0) || 1;
  return {
    top: all.slice(0, top).map((l) => ({ ...l, pct: (l.size / sum) * 100 })),
    uniqueCount: all.length,
  };
}

function selectFeaturedRepos(repos, login) {
  const candidates = repos.filter(
    (r) => !r.isArchived && !CONFIG.excludeRepos.includes(r.name) && r.name.toLowerCase() !== login.toLowerCase(),
  );
  const pinned = candidates.filter((r) => r.isPinned);
  const others = candidates
    .filter((r) => !r.isPinned)
    .sort((a, b) => b.stargazerCount - a.stargazerCount || (a.pushedAt < b.pushedAt ? 1 : -1));
  return [...pinned, ...others];
}

/* ───────────────────────────── MARKDOWN SECTIONS ───────────────────────────── */

const mdText = (s, max = 90) => {
  const clean = String(s ?? '').replace(/[\r\n|]+/g, ' ').replace(/</g, '&lt;').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

export function renderRecentRepos(repos, limit) {
  if (!repos.length) return '_No public repositories yet._';
  const rows = repos.slice(0, limit).map(
    (r) =>
      `| [**${r.name}**](${r.url}) | ${mdText(r.description) || (r.primaryLanguage ? `${r.primaryLanguage.name} project` : '—')} | ${r.primaryLanguage?.name ?? '—'} | ⭐ ${r.stargazerCount} | ${r.pushedAt.slice(0, 10)} |`,
  );
  return ['| Project | About | Language | Stars | Last push |', '| :-- | :-- | :-- | --: | --: |', ...rows].join('\n');
}

function describeEvent(e) {
  const full = e.repo?.name ?? '';
  const repo = `[${full.split('/')[1] ?? full}](https://github.com/${full})`;
  const p = e.payload ?? {};
  switch (e.type) {
    case 'PushEvent': {
      const n = p.size ?? p.commits?.length;
      return `⬆️ Pushed ${n ? `${n} commit${n > 1 ? 's' : ''}` : 'changes'} to ${repo}`;
    }
    case 'PullRequestEvent': {
      const a = p.pull_request?.merged ? 'merged' : p.action;
      return ['opened', 'closed', 'merged', 'reopened'].includes(a) ? `🔀 ${cap(a)} a pull request in ${repo}` : null;
    }
    case 'PullRequestReviewEvent':
      return `👀 Reviewed a pull request in ${repo}`;
    case 'IssuesEvent':
      return ['opened', 'closed', 'reopened'].includes(p.action) ? `🐞 ${cap(p.action)} an issue in ${repo}` : null;
    case 'CreateEvent':
      return p.ref_type === 'repository' ? `📦 Created repository ${repo}` : null;
    case 'ReleaseEvent':
      return `🚀 Released ${p.release?.tag_name ? `\`${p.release.tag_name}\` of ` : ''}${repo}`;
    case 'ForkEvent':
      return `🍴 Forked ${repo}`;
    case 'WatchEvent':
      return `⭐ Starred ${repo}`;
    default:
      return null;
  }
}

export function renderRecentActivity(d, limit) {
  const login = d.login;
  const seen = new Set();
  const lines = [];
  const pushLine = (text, date) => {
    if (!text || lines.length >= limit) return;
    const dStr = String(date || '').slice(0, 10);
    const key = `${text}|${dStr}`;
    if (seen.has(key)) return;
    seen.add(key);
    lines.push(`- ${text}${dStr ? ` <sub>· ${dStr}</sub>` : ''}`);
  };

  // 1. Live REST events (up to 90 days)
  for (const e of d.events || []) {
    if (e.repo?.name?.toLowerCase() === `${login}/${login}`.toLowerCase()) continue;
    pushLine(describeEvent(e), e.created_at);
  }

  // 2. Supplement from GraphQL 12-month contributions (never exposes private repo names)
  const col = d.contributionsCollection;
  if (col && lines.length < limit) {
    const items = [];
    for (const c of col.pullRequestContributions?.nodes || []) {
      const r = c?.pullRequest?.repository;
      if (!r || r.isPrivate) continue;
      const repoName = r.nameWithOwner?.split('/')[1] || r.nameWithOwner;
      items.push({ date: c.occurredAt || '', text: `🔀 ${cap(String(c.pullRequest.state || 'opened').toLowerCase())} PR in [${repoName}](https://github.com/${r.nameWithOwner})` });
    }
    for (const c of col.issueContributions?.nodes || []) {
      const r = c?.issue?.repository;
      if (!r || r.isPrivate) continue;
      const repoName = r.nameWithOwner?.split('/')[1] || r.nameWithOwner;
      items.push({ date: c.occurredAt || '', text: `🐞 Opened issue in [${repoName}](https://github.com/${r.nameWithOwner})` });
    }
    for (const c of col.repositoryContributions?.nodes || []) {
      const r = c?.repository;
      if (!r || r.isPrivate || r.nameWithOwner?.toLowerCase() === `${login}/${login}`.toLowerCase()) continue;
      const repoName = r.nameWithOwner?.split('/')[1] || r.nameWithOwner;
      items.push({ date: c.occurredAt || '', text: `📦 Created repository [${repoName}](${r.url})` });
    }
    for (const c of col.commitContributionsByRepository || []) {
      const r = c?.repository;
      if (!r || r.isPrivate || r.nameWithOwner?.toLowerCase() === `${login}/${login}`.toLowerCase()) continue;
      const n = c.contributions?.totalCount || 1;
      const dt = c.contributions?.nodes?.[0]?.occurredAt || '';
      const repoName = r.nameWithOwner?.split('/')[1] || r.nameWithOwner;
      items.push({ date: dt, text: `⬆️ Contributed ${n} commit${n > 1 ? 's' : ''} to [${repoName}](${r.url})` });
    }
    items.sort((a, b) => (a.date < b.date ? 1 : -1));
    for (const it of items) pushLine(it.text, it.date);
  }

  // 3. Final fallback from recent public repository pushes so activity is never blank
  if (lines.length < Math.min(4, limit)) {
    for (const r of d.repos || []) {
      if (!r || r.isArchived || r.name?.toLowerCase() === login.toLowerCase()) continue;
      pushLine(`🛠️ Updated [${r.name}](${r.url})${r.primaryLanguage ? ` (${r.primaryLanguage.name})` : ''}`, r.pushedAt);
      if (lines.length >= Math.min(5, limit)) break;
    }
  }

  return lines.length ? lines.join('\n') : '_No recent public activity._';
}

export function replaceBlock(src, name, content) {
  const re = new RegExp(`(<!--${name}:START-->)[\\s\\S]*?(<!--${name}:END-->)`);
  if (!re.test(src)) return src;
  return src.replace(re, (_, a, b) => `${a}\n${content}\n${b}`);
}

/* ───────────────────────────── MAIN ───────────────────────────── */

export function buildOutputs(d, readme) {
  const visible = (d.repos || []).filter((r) => r && !CONFIG.excludeRepos.includes(r.name));
  const stars = visible.reduce((s, r) => s + r.stargazerCount, 0);
  const langStats = computeLanguages(d.repos, {
    exclude: CONFIG.excludeLanguages,
    skipRepos: CONFIG.excludeRepos,
    top: CONFIG.topLanguageCount,
  });
  const streaks = computeStreaks(d.days);
  const cs = calendarStats(d.calendar);
  const recent = visible.filter((r) => !r.isArchived && r.name.toLowerCase() !== d.login.toLowerCase());
  const featured = selectFeaturedRepos(visible, d.login);
  const name = CONFIG.name || d.name || d.login;
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const files = {
    'assets/header.svg': renderHeader({
      ...CONFIG,
      name,
      avatar: d.avatar,
      initials,
      login: d.login,
      location: CONFIG.badgeTag,
    }),
    'assets/footer.svg': renderFooter(CONFIG.footer),
    'assets/divider.svg': renderDivider(),
    'assets/about.svg': renderAbout(d, CONFIG, {
      repoCount: visible.length,
      topLang: langStats.top[0]?.name || 'JavaScript',
    }),
    'assets/marquee.svg': renderMarquee(CONFIG.stack),
    'assets/stack.svg': renderStack(CONFIG.stack),
    'assets/stats.svg': renderStats({ ...d, repos: visible }, stars),
    'assets/languages.svg': renderLanguages(langStats.top),
    'assets/streak.svg': renderStreak(d, streaks, cs),
    'assets/trophies.svg': renderTrophies({ ...d, repos: visible }, stars, streaks, langStats.uniqueCount),
    'assets/activity.svg': renderActivity(d.calendar),
    'assets/city.svg': renderCity(d.calendar, cs),
    'assets/snake.svg': renderSnake(d.calendar),
    'assets/projects.svg': renderProjects(featured),
    'assets/quote.svg': renderQuote(),
  };
  for (const s of CONFIG.socials) files[`assets/social-${s.id}.svg`] = renderSocial(s);
  for (const k of Object.keys(TITLE_ICONS)) files[`assets/icon-${k}.svg`] = renderTitleIcon(k);

  let md = readme;
  md = replaceBlock(md, 'RECENT_REPOS', renderRecentRepos(recent, CONFIG.recentRepoCount));
  md = replaceBlock(md, 'RECENT_ACTIVITY', renderRecentActivity(d, CONFIG.recentActivityCount));
  return { files, readme: md };
}

async function main() {
  const login = process.env.GH_USER || process.env.GITHUB_REPOSITORY_OWNER || 'gmkavindu';
  console.log(`Fetching GitHub profile data for ${login}…`);
  const data = await fetchData(login);
  const readme = await readFile('README.md', 'utf8');
  const out = buildOutputs(data, readme);

  await mkdir('assets', { recursive: true });
  for (const [file, content] of Object.entries(out.files)) await writeFile(file, content);
  await writeFile('README.md', out.readme);
  console.log(`Done: ${Object.keys(out.files).length} SVGs + README updated.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

