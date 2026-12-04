export type Language = 'uz' | 'ru' | 'en';

export type StationId =
  | 'ovozli-savdo'
  | 'dentamed-crm'
  | 'edutrack-crm'
  | 'green-api-chat'
  | 'open-source-arsenal';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProjectStation {
  id: StationId;
  indexLabel: string;
  shortLabel: string;
  handle?: string;
  accentHex: string;
  accentNumber: number;
  secondaryHex: string;
  position: Vec3;
  orbitRadius: number;
  orbitAngleRad: number;
  tech: string[];
  link: string;
  linkType: 'telegram' | 'webapp' | 'github';
  geniePrompt: string;
  copy: Record<
    Language,
    {
      title: string;
      subtitle: string;
      description: string;
      highlights: string[];
      ctaLabel: string;
    }
  >;
}

export const CONTACT_LINKS = {
  github: 'https://github.com/jaskarov',
  linkedin: 'https://www.linkedin.com/in/javohir-asqarov-9a6a26438/',
  portfolio: 'https://bestportfoliyo.vercel.app',
} as const;

export const WORLD_RADIUS = 44;
export const STATION_ORBIT_RADIUS = 20;

function stationPos(angleDeg: number, radius: number, y: number): Vec3 {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((Math.sin(rad) * radius).toFixed(2)),
    y,
    z: Number((-Math.cos(rad) * radius).toFixed(2)),
  };
}

export const PROJECT_STATIONS: ProjectStation[] = [
  {
    id: 'ovozli-savdo',
    indexLabel: '01',
    shortLabel: 'Ovozli Savdo',
    handle: '@Ovozli_SavdoBOT',
    accentHex: '#f59e0b',
    accentNumber: 0xf59e0b,
    secondaryHex: '#fbbf24',
    orbitRadius: STATION_ORBIT_RADIUS,
    orbitAngleRad: (-72 * Math.PI) / 180,
    position: stationPos(-72, STATION_ORBIT_RADIUS, 2.0),
    tech: ['Python 3.11', 'Gemini AI', 'SQLite WAL', 'Docker'],
    link: 'https://t.me/Ovozli_SavdoBOT',
    linkType: 'telegram',
    geniePrompt:
      'Continuous first-person cockpit POV gliding gently inside a dark obsidian orbital vault illuminated by a faceted golden acoustic crystal radiating warm amber harmonic rings, smooth zero-gravity propulsion forward, soft metallic resonance ticks and crisp glass chimes.',
    copy: {
      uz: {
        title: 'Ovozli Savdo AI',
        subtitle: 'Chakana savdo uchun 24/7 ovozli AI POS va qarz daftari',
        description:
          "Do'kon egalari uchun 24/7 ishlaydigan ovozli savdo va qarz hisobi AI boti. Ovozli xabarlarni soniyalar ichida aniq bitimlar, qoldiqlar va mijoz qarz daftariga aylantiradi.",
        highlights: [
          'Tabiiy ovozli buyruqlardan avtomatik savdo va qarz yozuvlari',
          'SQLite WAL bilan yuqori tezlikdagi ishonchli tranzaksiyalar',
          'Docker konteynerida barqaror 24/7 ishlab chiqarish arxitekturasi',
        ],
        ctaLabel: 'Telegram botni ochish',
      },
      ru: {
        title: 'Ovozli Savdo AI',
        subtitle: '24/7 голосовой AI POS и учёт долгов для розничной торговли',
        description:
          'Круглосуточный голосовой AI-бот для розничного бизнеса: превращает голосовые сообщения в точные сделки, учёт продаж и книгу долгов клиентов в реальном времени.',
        highlights: [
          'Мгновенное преобразование речи в структурированные сделки',
          'Надёжное хранение транзакций на базе SQLite WAL',
          'Стабильное развёртывание 24/7 в Docker-инфраструктуре',
        ],
        ctaLabel: 'Открыть Telegram-бот',
      },
      en: {
        title: 'Ovozli Savdo AI',
        subtitle: '24/7 Voice-to-Deal POS & debt ledger AI bot for retail',
        description:
          '24/7 Voice-to-Deal POS and debt ledger AI bot engineered for retail businesses. Converts natural voice notes into structured transactions, stock updates, and customer balances.',
        highlights: [
          'Voice-to-deal extraction powered by Gemini AI',
          'High-concurrency transactional ledger on SQLite WAL',
          'Containerized Docker deployment built for continuous uptime',
        ],
        ctaLabel: 'Open Telegram Bot',
      },
    },
  },
  {
    id: 'dentamed-crm',
    indexLabel: '02',
    shortLabel: 'DentaMed CRM',
    accentHex: '#10b981',
    accentNumber: 0x10b981,
    secondaryHex: '#34d399',
    orbitRadius: STATION_ORBIT_RADIUS,
    orbitAngleRad: (0 * Math.PI) / 180,
    position: stationPos(0, STATION_ORBIT_RADIUS + 2, 2.8),
    tech: ['React', 'TypeScript', 'Python', 'Telegram WebApp SDK'],
    link: 'https://dentamed-hospital-crm.vercel.app',
    linkType: 'webapp',
    geniePrompt:
      'Continuous first-person glide through a serene obsidian architectural observatory hall with a suspended emerald precision glass cross and translucent green geometric schedule grids floating in dark space, smooth forward motion, subtle crisp glass clicks.',
    copy: {
      uz: {
        title: 'DentaMed Klinika CRM',
        subtitle: 'Stomatologiya klinikasi CRM va Telegram Mini App ekotizimi',
        description:
          "Stomatologiya klinikalari uchun to'liq funksional CRM tizimi va Telegram Mini App. Qurilmalararo CloudStorage sinxronizatsiyasi orqali qabul jadvali, bemor tarixi va to'lovlarni boshqaradi.",
        highlights: [
          'Telegram Mini App bilan tezkor shifokor va administrator ish oqimi',
          'Qurilmalararo CloudStorage sinxronizatsiyasi va real vaqt jadvali',
          'React, TypeScript va Python backend asosidagi modulli arxitektura',
        ],
        ctaLabel: 'Jonli ilovani ochish',
      },
      ru: {
        title: 'DentaMed Klinika CRM',
        subtitle: 'Full-stack CRM стоматологической клиники + Telegram Mini App',
        description:
          'Полнофункциональная CRM-система для стоматологической клиники с Telegram Mini App и кросс-девайсной синхронизацией CloudStorage для расписания врачей и карт пациентов.',
        highlights: [
          'Единый интерфейс расписания и историй пациентов в веб и Telegram',
          'Кросс-устройственная синхронизация через CloudStorage',
          'Надёжный стек React, TypeScript, Python и Telegram WebApp SDK',
        ],
        ctaLabel: 'Открыть приложение',
      },
      en: {
        title: 'DentaMed Klinika CRM',
        subtitle: 'Full-stack Dental Clinic CRM & Telegram Mini App',
        description:
          'Full-stack Dental Clinic CRM and Telegram Mini App featuring cross-device CloudStorage sync for appointment schedules, patient histories, and clinical operations.',
        highlights: [
          'Unified clinic schedule grid across desktop web and Telegram Mini App',
          'Seamless cross-device state persistence with CloudStorage sync',
          'Type-safe React + TypeScript frontend paired with Python backend',
        ],
        ctaLabel: 'Launch Live App',
      },
    },
  },
  {
    id: 'edutrack-crm',
    indexLabel: '03',
    shortLabel: 'EduTrack CRM',
    accentHex: '#22d3ee',
    accentNumber: 0x22d3ee,
    secondaryHex: '#67e8f9',
    orbitRadius: STATION_ORBIT_RADIUS,
    orbitAngleRad: (72 * Math.PI) / 180,
    position: stationPos(72, STATION_ORBIT_RADIUS, 1.8),
    tech: ['React', 'Supabase', 'Multi-tenant RLS', 'Telegram Bot'],
    link: 'https://edutrack-oquv-markaz.vercel.app',
    linkType: 'webapp',
    geniePrompt:
      'Continuous first-person camera gliding around a suspended multi-layered translucent cyan orbital cube in deep obsidian space with fine titanium rings and eight luminous corner anchor nodes, steady forward flight, quiet optical prism clicks.',
    copy: {
      uz: {
        title: "EduTrack O'quv Markaz CRM",
        subtitle: "Ko'p ijarachili o'quv markaz CRM va avtomatlashgan bot tizimi",
        description:
          "O'quv markazlari uchun ko'p ijarachili (Multi-tenant RLS) CRM platformasi va avtomatlashtirilgan Telegram bot ekotizimi. Guruhlar, davomat, oylik to'lovlar va ota-ona xabarnomalarini birlashtiradi.",
        highlights: [
          "Supabase Row-Level Security asosidagi izolyatsiyalangan ko'p ijarachili arxitektura",
          "Avtomatlashtirilgan Telegram bot orqali davomat va to'lov nazorati",
          "O'qituvchi, talaba va moliya ko'rsatkichlari uchun yagona boshqaruv paneli",
        ],
        ctaLabel: 'Platformani ochish',
      },
      ru: {
        title: "EduTrack O'quv Markaz CRM",
        subtitle: 'Мультитенантная CRM учебного центра и экосистема Telegram-ботов',
        description:
          'Мультитенантная CRM-платформа для учебных центров на Supabase RLS с автоматизированной экосистемой Telegram-ботов для учёта групп, посещаемости и оплат.',
        highlights: [
          'Строгая изоляция филиалов и центров через Multi-tenant Supabase RLS',
          'Автоматические уведомления о посещаемости и оплатах в Telegram',
          'Быстрый клиентский интерфейс на React для администраторов и преподавателей',
        ],
        ctaLabel: 'Открыть платформу',
      },
      en: {
        title: "EduTrack O'quv Markaz CRM",
        subtitle: 'Multi-tenant Education Center CRM & Telegram Bot Ecosystem',
        description:
          'Multi-tenant Education Center CRM powered by Supabase Row-Level Security and an automated Telegram bot ecosystem for attendance tracking, billing, and student cohorts.',
        highlights: [
          'Strict tenant isolation engineered with PostgreSQL Multi-tenant RLS',
          'Automated parent and student alerts via integrated Telegram Bot',
          'Streamlined React workspace for cohorts, attendance, and finance',
        ],
        ctaLabel: 'Open Platform',
      },
    },
  },
  {
    id: 'green-api-chat',
    indexLabel: '04',
    shortLabel: 'GREEN-API Chat',
    accentHex: '#10b981',
    accentNumber: 0x10b981,
    secondaryHex: '#22d3ee',
    orbitRadius: STATION_ORBIT_RADIUS,
    orbitAngleRad: (144 * Math.PI) / 180,
    position: stationPos(144, STATION_ORBIT_RADIUS + 1.5, -1.2),
    tech: ['React 19', 'TypeScript', 'Vite', 'Tailwind v4', 'Vitest'],
    link: 'https://green-api-chat-taupe.vercel.app',
    linkType: 'webapp',
    geniePrompt:
      'Continuous first-person flight moving gracefully between sleek dark smoked-glass communication monolith nodes linked by fine glowing cyan and emerald fiber-optic light conduits in deep space, crisp tactile acoustic notification taps.',
    copy: {
      uz: {
        title: 'GREEN-API Chat Client',
        subtitle: 'Optimistic UI va Web Audio bildirishnomali tezkor veb-messenjer',
        description:
          "Yuqori tezlikdagi real vaqt veb-messenjer mijoz ilovasi. Optimistic UI orqali kechikishsiz xabar almashish va protsedurali Web Audio tovush bildirishnomalari bilan jihozlangan.",
        highlights: [
          'React 19 va Optimistic UI yordamida bir zumda aks etuvchi xabar oqimi',
          'Protsedurali Web Audio API ovozli bildirishnomalar va barqaror sinxronizatsiya',
          'Tailwind v4 interfeysi va Vitest bilan qamrab olingan ishonchli testlar',
        ],
        ctaLabel: 'Chat mijozini ochish',
      },
      ru: {
        title: 'GREEN-API Chat Client',
        subtitle: 'Высокоскоростной веб-мессенджер с Optimistic UI и Web Audio',
        description:
          'Скоростной веб-клиент мессенджера в реальном времени с Optimistic UI для мгновенного отклика и процедурными звуковыми уведомлениями на Web Audio API.',
        highlights: [
          'Мгновенная отправка и обновление чатов на React 19 с Optimistic UI',
          'Точные звуковые уведомления на базе Web Audio API',
          'Современная сборка Vite, Tailwind v4 и модульные тесты Vitest',
        ],
        ctaLabel: 'Открыть чат-клиент',
      },
      en: {
        title: 'GREEN-API Chat Client',
        subtitle: 'High-speed real-time web messenger with Optimistic UI',
        description:
          'High-speed real-time web messenger client engineered with Optimistic UI updates and crisp procedural Web Audio notifications for zero-lag conversations.',
        highlights: [
          'Instantaneous message rendering built with React 19 and Optimistic UI',
          'Procedural Web Audio notification cues and responsive chat threads',
          'Modern TypeScript, Vite, Tailwind v4 stack verified with Vitest',
        ],
        ctaLabel: 'Launch Chat Client',
      },
    },
  },
  {
    id: 'open-source-arsenal',
    indexLabel: '05',
    shortLabel: 'Open-Source & AI',
    accentHex: '#22d3ee',
    accentNumber: 0x22d3ee,
    secondaryHex: '#f59e0b',
    orbitRadius: STATION_ORBIT_RADIUS,
    orbitAngleRad: (-144 * Math.PI) / 180,
    position: stationPos(-144, STATION_ORBIT_RADIUS + 1.5, -0.8),
    tech: ['System Design Primer', 'vercel-labs/agent-desktop', 'Jasper Master Skill', 'Jev System One'],
    link: 'https://github.com/jaskarov',
    linkType: 'github',
    geniePrompt:
      'Continuous first-person glide through a monumental constellation of tall brushed obsidian architectural monoliths etched with warm gold and soft cyan filament bridges floating in star-filled space, calm forward propulsion, refined stone and metallic clicks.',
    copy: {
      uz: {
        title: 'Open-Source & AI Agent Arsenal',
        subtitle: "Ochiq kodli hissalar va avtonom AI agent arxitekturalari",
        description:
          "donnemartin/system-design-primer (310k+ yulduz) o'zbekcha tarjimasining rasmiy qo'llab-quvvatlovchisi, vercel-labs/agent-desktop (#786) ishtirokchisi hamda Jasper Master Skill va Jev System One muallifi.",
        highlights: [
          "donnemartin/system-design-primer (310k+ stars) — o'zbek tilidagi tarjima rahbari",
          'vercel-labs/agent-desktop (#786) — ochiq kodli hissa va muhandislik yechimi',
          'Jasper Master Skill & Jev System One — shaxsiy AI agent tizimlari muallifi',
        ],
        ctaLabel: 'GitHub profilini ochish',
      },
      ru: {
        title: 'Open-Source & AI Agent Arsenal',
        subtitle: 'Вклад в Open-Source и авторские системы AI-агентов',
        description:
          'Мейнтейнер узбекского перевода donnemartin/system-design-primer (310k+ звёзд), контрибьютор vercel-labs/agent-desktop (#786), а также создатель Jasper Master Skill и Jev System One.',
        highlights: [
          'Мейнтейнер узбекской локализации donnemartin/system-design-primer (310k+ stars)',
          'Контрибьютор в vercel-labs/agent-desktop (PR #786)',
          'Создатель экосистем AI-агентов Jasper Master Skill и Jev System One',
        ],
        ctaLabel: 'Открыть GitHub',
      },
      en: {
        title: 'Open-Source & AI Agent Arsenal',
        subtitle: 'Open-source leadership & autonomous AI agent frameworks',
        description:
          'Maintainer of the Uzbek translation for donnemartin/system-design-primer (310k+ stars), contributor to vercel-labs/agent-desktop (#786), and creator of Jasper Master Skill & Jev System One.',
        highlights: [
          'Maintainer of Uzbek translation for donnemartin/system-design-primer (310k+ stars)',
          'Open-source contributor to vercel-labs/agent-desktop (#786)',
          'Creator of Jasper Master Skill & Jev System One agentic workflows',
        ],
        ctaLabel: 'View GitHub Profile',
      },
    },
  },
];

export const OBSERVATORY_GENIE_PROMPT =
  'Continuous first-person cockpit POV gently flying forward inside a serene obsidian deep-space astronomical observatory with slow-rotating brushed gold and cyan holographic astrolabe rings and distant soft starlight, smooth continuous flight, subtle metallic mechanical clicks.';

export function getStationById(id: StationId | null): ProjectStation | null {
  if (!id) return null;
  return PROJECT_STATIONS.find((s) => s.id === id) ?? null;
}
