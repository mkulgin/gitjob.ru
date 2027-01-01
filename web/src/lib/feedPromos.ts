export interface FeedPromoItem {
  id: string;
  badge: string;
  titlePrefix: string;
  highlight: string;
  titleSuffix?: string;
  description: string;
  cta: string;
  href: string;
  icon: "telegram" | "ai" | "shield" | "radar" | "clicks" | "data" | "code";
  theme: {
    box: string;
    iconBg: string;
    badgeText: string;
    highlightText: string;
    btnHover: string;
  };
}

export const FEED_PROMOS: FeedPromoItem[] = [
  {
    id: "bezsmuzi",
    badge: "От команды GitJob · Telegram",
    titlePrefix: "Рынок IT, технологии и живые наблюдения - в нашем Telegram-канале ",
    highlight: "@bezsmuzi",
    description:
      "Без воды и глянца: что реально происходит с наймом, вилками и продуктами в IT.",
    cta: "Подписаться @bezsmuzi ↗",
    href: "https://t.me/bezsmuzi",
    icon: "telegram",
    theme: {
      box: "border-sky-200/90 border-l-sky-500 bg-sky-50/70",
      iconBg: "bg-sky-500",
      badgeText: "text-sky-800",
      highlightText: "text-sky-700",
      btnHover: "hover:bg-sky-600",
    },
  },
  {
    id: "1app",
    badge: "От команды GitJob · AI API",
    titlePrefix: "Пишете на GPT, Claude или Gemini? Все модели через один API - ",
    highlight: "1app.ru",
    description:
      "Единый OpenAI-совместимый шлюз без лишней обвязки и проблем с оплатой. Подключил ключ - и сразу в прод.",
    cta: "Посмотреть 1app.ru ↗",
    href: "https://1app.ru",
    icon: "ai",
    theme: {
      box: "border-violet-200/90 border-l-violet-500 bg-violet-50/70",
      iconBg: "bg-violet-500",
      badgeText: "text-violet-800",
      highlightText: "text-violet-700",
      btnHover: "hover:bg-violet-600",
    },
  },
  {
    id: "findrisk",
    badge: "От команды GitJob · Безопасность",
    titlePrefix: "Давно проверяли свой сайт на уязвимости? Загляните на ",
    highlight: "findrisk.ru",
    description:
      "Бережно просканируем проект на известные дыры и поможем снизить риск взлома и утечки данных раньше, чем их найдут боты.",
    cta: "Проверить сайт ↗",
    href: "https://findrisk.ru",
    icon: "radar",
    theme: {
      box: "border-emerald-200/90 border-l-emerald-500 bg-emerald-50/70",
      iconBg: "bg-emerald-600",
      badgeText: "text-emerald-800",
      highlightText: "text-emerald-700",
      btnHover: "hover:bg-emerald-600",
    },
  },
  {
    id: "botprotection",
    badge: "От команды GitJob · Защита от ботов",
    titlePrefix: "Боты грузят сервер и подбирают пароли? Есть ",
    highlight: "botprotection.ru",
    description:
      "Бесплатно покажем, кто и как стучится на ваш сайт - без блокировок. А если нужна броня, включим активную защиту.",
    cta: "Открыть botprotection.ru ↗",
    href: "https://botprotection.ru",
    icon: "shield",
    theme: {
      box: "border-amber-200/90 border-l-amber-500 bg-amber-50/70",
      iconBg: "bg-amber-500",
      badgeText: "text-amber-800",
      highlightText: "text-amber-700",
      btnHover: "hover:bg-amber-600",
    },
  },
  {
    id: "xmldatafeed",
    badge: "От команды GitJob · Данные и фиды",
    titlePrefix: "Нужно спарсить сайт, собрать фид или сделать SEO-чек? Вам на ",
    highlight: "xmldatafeed.com",
    description:
      "Собрали готовые сервисы для работы с данными в одном каталоге - чтобы не писать очередной велосипед с нуля.",
    cta: "Открыть каталог ↗",
    href: "https://xmldatafeed.com",
    icon: "data",
    theme: {
      box: "border-indigo-200/90 border-l-indigo-500 bg-indigo-50/70",
      iconBg: "bg-indigo-500",
      badgeText: "text-indigo-800",
      highlightText: "text-indigo-700",
      btnHover: "hover:bg-indigo-600",
    },
  },
  {
    id: "clickfraud",
    badge: "От команды GitJob · Антифрод рекламы",
    titlePrefix: "Реклама в Директе или VK съедает бюджет впустую? Попробуйте ",
    highlight: "clickfraud.ru",
    description:
      "Отсекаем ботов и скликивание, даём честный аудит трафика. Первые 7 дней можно спокойно протестировать бесплатно.",
    cta: "Попробовать 7 дней ↗",
    href: "https://clickfraud.ru",
    icon: "clicks",
    theme: {
      box: "border-rose-200/90 border-l-rose-500 bg-rose-50/70",
      iconBg: "bg-rose-500",
      badgeText: "text-rose-800",
      highlightText: "text-rose-700",
      btnHover: "hover:bg-rose-600",
    },
  },
  {
    id: "notissimus",
    badge: "От команды GitJob · Кто мы",
    titlePrefix: "Кто вообще сделал GitJob? Познакомьтесь с ",
    highlight: "notissimus.com",
    description:
      "Делаем приложения, веб-сервисы и полезные инструменты для бизнеса и разработчиков. Заходите посмотреть, чем ещё мы живём.",
    cta: "Узнать о Notissimus ↗",
    href: "https://notissimus.com",
    icon: "code",
    theme: {
      box: "border-slate-300/90 border-l-slate-700 bg-slate-50/80",
      iconBg: "bg-slate-800",
      badgeText: "text-slate-700",
      highlightText: "text-slate-900",
      btnHover: "hover:bg-slate-700",
    },
  },
  {
    id: "for-companies",
    badge: "Для компаний и тимлидов · Бесплатно",
    titlePrefix: "Ищете IT-специалистов в команду? Подключите карьерный сайт на ",
    highlight: "gitjob.ru",
    description:
      "Бот бесплатно подтянет свежие IT-вакансии с вашего сайта или ATS, а кандидаты будут откликаться напрямую к вам без посредников.",
    cta: "Подключить сайт →",
    href: "/for-companies",
    icon: "code",
    theme: {
      box: "border-emerald-200/90 border-l-emerald-600 bg-emerald-50/60",
      iconBg: "bg-emerald-700",
      badgeText: "text-emerald-800",
      highlightText: "text-emerald-800",
      btnHover: "hover:bg-emerald-700",
    },
  },
];
