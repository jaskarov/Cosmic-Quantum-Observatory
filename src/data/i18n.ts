import type { Language } from './stations';

export interface TranslationBundle {
  brandTitle: string;
  heroName: string;
  heroRole: string;
  heroCoreHint: string;
  audioOn: string;
  audioOff: string;
  audioToggleAria: string;
  languageLabel: string;
  controlsMove: string;
  controlsLook: string;
  controlsInspect: string;
  radarTitle: string;
  returnToCore: string;
  hideDock: string;
  showDock: string;
  closeCard: string;
  keyHighlights: string;
  techStack: string;
  autopilotEngaged: string;
  freeFlight: string;
  coreDistanceLabel: string;
  contactGitHub: string;
  contactLinkedIn: string;
  contactPortfolio: string;
  joystickLabel: string;
  liveWorldButton: string;
  liveWorldTitle: string;
  liveWorldSubtitle: string;
  liveWorldPromptLabel: string;
  liveWorldLaunch: string;
  liveWorldConnecting: string;
  liveWorldStop: string;
  liveWorldSteerPlaceholder: string;
  liveWorldSteerSend: string;
  liveWorldControlsHint: string;
  liveWorldTimeLeft: string;
  liveWorldPresetCore: string;
  liveWorldEnded: string;
  webglUnavailableTitle: string;
  webglUnavailableBody: string;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  uz: {
    brandTitle: 'Quantum Observatory',
    heroName: 'Javohirbek Asqarov (Jasper)',
    heroRole: 'AI & Full-Stack Arxitektor',
    heroCoreHint: 'Loyiha stansiyasini tanlang yoki fazoda erkin uching',
    audioOn: 'Ovoz yoqilgan',
    audioOff: 'Ovozsiz',
    audioToggleAria: 'Ambient ovozni yoqish yoki ochirish',
    languageLabel: 'Tilni tanlash',
    controlsMove: 'WASD / Strelkalar — Uchish',
    controlsLook: 'Sichqoncha bilan surish — Qarash',
    controlsInspect: 'Bosish / Radar — Avtopilot',
    radarTitle: 'Orbital Radar',
    returnToCore: 'Markaz',
    hideDock: 'Panelni yashirish',
    showDock: 'Panelni ochish',
    closeCard: 'Yopish',
    keyHighlights: 'Asosiy imkoniyatlar',
    techStack: 'Texnologiyalar',
    autopilotEngaged: 'Avtopilot',
    freeFlight: 'Erkin parvoz',
    coreDistanceLabel: 'Markazgacha',
    contactGitHub: 'GitHub',
    contactLinkedIn: 'LinkedIn',
    contactPortfolio: 'Portfolio',
    joystickLabel: 'Dron boshqaruv joystigi',
    liveWorldButton: 'Jonli Dunyo',
    liveWorldTitle: 'Genie 4 Jonli Dunyo Portali',
    liveWorldSubtitle:
      'Real vaqtda boshqariladigan interaktiv video-dunyo oqimi (720p, 120 soniyagacha).',
    liveWorldPromptLabel: 'Dunyo tavsifi',
    liveWorldLaunch: 'Jonli dunyoni ishga tushirish',
    liveWorldConnecting: 'WebRTC ulanmoqda...',
    liveWorldStop: 'Seansni toxtatish',
    liveWorldSteerPlaceholder: 'Muhitni ozgartirish buyrugi (masalan: yorqinroq oltin halqalar)...',
    liveWorldSteerSend: 'Yonalish berish',
    liveWorldControlsHint: 'WASD / Strelkalar — harakat · Matn orqali sahnani boshqarish',
    liveWorldTimeLeft: 'Qolgan vaqt',
    liveWorldPresetCore: 'Kvant Yadro',
    liveWorldEnded: 'Jonli dunyo seansi yakunlandi.',
    webglUnavailableTitle: '3D WebGL muhiti mavjud emas',
    webglUnavailableBody:
      'Brauzeringizda WebGL ochirilgan. Quyidagi radar orqali barcha loyihalarni korishingiz mumkin.',
  },
  ru: {
    brandTitle: 'Quantum Observatory',
    heroName: 'Javohirbek Asqarov (Jasper)',
    heroRole: 'AI & Full-Stack Архитектор',
    heroCoreHint: 'Выберите станцию на радаре или свободно исследуйте орбиту',
    audioOn: 'Звук вкл.',
    audioOff: 'Без звука',
    audioToggleAria: 'Включить или выключить эмбиент-звук',
    languageLabel: 'Выбор языка',
    controlsMove: 'WASD / Стрелки — Полёт',
    controlsLook: 'Перетаскивание — Обзор',
    controlsInspect: 'Клик / Радар — Автопилот',
    radarTitle: 'Орбитальный радар',
    returnToCore: 'Ядро',
    hideDock: 'Скрыть панель',
    showDock: 'Показать панель',
    closeCard: 'Закрыть',
    keyHighlights: 'Ключевые особенности',
    techStack: 'Стек технологий',
    autopilotEngaged: 'Автопилот',
    freeFlight: 'Свободный полёт',
    coreDistanceLabel: 'До ядра',
    contactGitHub: 'GitHub',
    contactLinkedIn: 'LinkedIn',
    contactPortfolio: 'Портфолио',
    joystickLabel: 'Джойстик управления дроном',
    liveWorldButton: 'Живой Мир',
    liveWorldTitle: 'Портал Живого Мира Genie 4',
    liveWorldSubtitle:
      'Интерактивная генерация мира в реальном времени по WebRTC (720p, до 120 сек.).',
    liveWorldPromptLabel: 'Описание мира',
    liveWorldLaunch: 'Запустить живой мир',
    liveWorldConnecting: 'Подключение WebRTC...',
    liveWorldStop: 'Завершить сеанс',
    liveWorldSteerPlaceholder: 'Изменить сцену (напр.: добавить изумрудное свечение)...',
    liveWorldSteerSend: 'Направить',
    liveWorldControlsHint: 'WASD / Стрелки — движение · Текст — управление сценой',
    liveWorldTimeLeft: 'Осталось',
    liveWorldPresetCore: 'Квантовое Ядро',
    liveWorldEnded: 'Сеанс живого мира завершён.',
    webglUnavailableTitle: 'Среда WebGL недоступна',
    webglUnavailableBody:
      'WebGL отключён в браузере. Все проекты доступны для просмотра через нижнюю панель.',
  },
  en: {
    brandTitle: 'Quantum Observatory',
    heroName: 'Javohirbek Asqarov (Jasper)',
    heroRole: 'AI & Full-Stack Architect',
    heroCoreHint: 'Select a station on the orbital radar or fly freely in space',
    audioOn: 'Sound On',
    audioOff: 'Muted',
    audioToggleAria: 'Toggle ambient observatory audio',
    languageLabel: 'Select language',
    controlsMove: 'WASD / Arrows — Fly',
    controlsLook: 'Drag — Look around',
    controlsInspect: 'Click / Radar — Autopilot',
    radarTitle: 'Orbital Radar',
    returnToCore: 'Core',
    hideDock: 'Hide Controls',
    showDock: 'Show Controls',
    closeCard: 'Close',
    keyHighlights: 'Key Highlights',
    techStack: 'Stack',
    autopilotEngaged: 'Autopilot',
    freeFlight: 'Free Flight',
    coreDistanceLabel: 'Core Dist',
    contactGitHub: 'GitHub',
    contactLinkedIn: 'LinkedIn',
    contactPortfolio: 'Portfolio',
    joystickLabel: 'Drone flight joystick',
    liveWorldButton: 'Live World',
    liveWorldTitle: 'Genie 4 Live World Portal',
    liveWorldSubtitle:
      'Real-time steerable 720p interactive world stream over WebRTC (up to 120s).',
    liveWorldPromptLabel: 'World Prompt',
    liveWorldLaunch: 'Launch Live World',
    liveWorldConnecting: 'Connecting WebRTC...',
    liveWorldStop: 'Stop Session',
    liveWorldSteerPlaceholder: 'Steer the world (e.g. reveal golden orbital arches)...',
    liveWorldSteerSend: 'Steer',
    liveWorldControlsHint: 'WASD / Arrows — navigate · Text prompt — steer scene',
    liveWorldTimeLeft: 'Time left',
    liveWorldPresetCore: 'Quantum Core',
    liveWorldEnded: 'Live world session completed.',
    webglUnavailableTitle: '3D WebGL Unavailable',
    webglUnavailableBody:
      'WebGL rendering is unavailable in this browser. Browse all stations using the radar dock below.',
  },
};
