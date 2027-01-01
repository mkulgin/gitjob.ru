import type { Metadata } from "next";
import Link from "next/link";
import { API_INTERNAL, safeJsonLd } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Что нового на GitJob.ru - дневник обновлений",
  description:
    "Простым языком рассказываем, как развивается GitJob.ru: новые полезные функции, прямые вакансии от компаний и улучшения, которые экономят время при поиске работы в IT.",
  alternates: { canonical: "https://gitjob.ru/changelog" },
  openGraph: {
    title: "Что нового на GitJob.ru - дневник обновлений",
    description:
      "Открытый дневник проекта: что мы улучшили на сайте и в боте, чтобы искать работу в IT было проще и спокойнее.",
    url: "https://gitjob.ru/changelog",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

type TagKind = "new" | "sources" | "ux" | "fix" | "legal";

interface ReleaseItem {
  kind: TagKind;
  lead: string;
  text: string;
}

interface ReleaseDay {
  date: string;
  version: string;
  title: string;
  summary: string;
  items: ReleaseItem[];
}

const TAG_META: Record<TagKind, { label: string; cls: string }> = {
  new: { label: "Новое", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  sources: { label: "Вакансии", cls: "bg-sky-50 text-sky-800 border-sky-200" },
  ux: { label: "Удобнее", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  fix: { label: "Починили", cls: "bg-neutral-100 text-neutral-700 border-neutral-200" },
  legal: { label: "Открытость", cls: "bg-indigo-50 text-indigo-800 border-indigo-200" },
};

const RELEASES: ReleaseDay[] = [
  {
    date: "31 декабря 2026",
    version: "v1.24",
    title: "Карьерный ИИ-чат по живой базе вакансий (Бета) и честная 5-факторная оценка резюме",
    summary:
      "Запустили бета-версию карьерного робота, который общается с вами по ~2 000 живых прямых вакансий, вилок и компаний GitJob.ru, а также прокачали разбор резюме на /match.",
    items: [
      {
        kind: "new",
        lead: "Карьерный ИИ-чат (Бета) на всех страницах и на /chat.",
        text: "В правом нижнем углу появилась аккуратная кнопка «Спросить бота» (можно свернуть в любой момент по крестику или Escape, либо развернуть на /chat). Бот ищет по гибридному векторному индексу pgvector (HNSW) + живым вилкам и компаниям, принимает PDF/Word резюме прямо в диалог (152-ФЗ, zero-retention) и показывает кликабельные карточки вакансий.",
      },
      {
        kind: "ux",
        lead: "Разбор резюме на /match теперь сверяет ваш стек с базой GitJob.ru.",
        text: "Показываем реальное число активных вакансий по вашей роли, долю удалёнки, какие востребованные навыки уже есть и каких не хватает для роста вилки, а оценка строится по прозрачной 5-факторной рубрике с разбивкой прямо в карточке.",
      },
      {
        kind: "legal",
        lead: "Полная изоляция и 152-ФЗ без хранения данных.",
        text: "История диалога в чате живёт только в sessionStorage вашей вкладки, файлы резюме читаются строго в RAM, а ФИО и контакты вырезаются локально на сервере в РФ до обращения к ИИ.",
      },
    ],
  },
  {
    date: "31 декабря 2026",
    version: "v1.23",
    title: "Проверка любого работодателя РФ и ИП за 5 секунд, сравнение компаний и калькулятор НДФЛ 13%-22%",
    summary:
      "Сделали проект полезнее не только для поиска вакансий, но и на этапе проверки оффера: теперь можно за пару секунд проверить любую компанию РФ или ИП по госреестрам, сравнить два предложения рядом и посчитать реальную сумму «на руки».",
    items: [
      {
        kind: "new",
        lead: "Открытый сервис проверки работодателей /check и команда /check в боте.",
        text: "Введите название компании, ИП или ИНН (даже если у них нет вакансий на GitJob) - покажем ЕГРЮЛ/ЕГРИП, выручку и прибыль, ИТ-аккредитацию, суды КАД Арбитр, долги ФССП, проверки Роструда, госконтракты 44-ФЗ и граф связанных юрлиц. Работает на сайте и прямо в @gitjobru_bot (можно просто прислать ИНН в чат).",
      },
      {
        kind: "new",
        lead: "Сравнение двух компаний рядом.",
        text: "На странице /check появилась кнопка «Сравнить 2 компании» - удобно сопоставить два оффера по выручке, штату, ИТ-аккредитации и надёжности, а затем поделиться ссылкой на сравнение в Telegram.",
      },
      {
        kind: "new",
        lead: "Калькулятор «Гросс ↔ На руки» с прогрессивной шкалой НДФЛ 13%-22%.",
        text: "На странице /salary можно мгновенно перевести гросс в реальную сумму на руки (с учётом эффективной ставки и разницы январь/декабрь), а также сравнить с ИП УСН 6% и самозанятостью.",
      },
      {
        kind: "sources",
        lead: "Новые инженерные разделы и прямые источники.",
        text: "Открыли отдельные разделы для робототехники, ЧПУ, БПЛА/БАС, Embedded/FPGA, АСУ ТП, инженеров ЦОД/СКС/ВОЛС, SecOps/SOC и проектировщиков CAD/BIM. Подключили новые прямые карьерные сайты (включая ЦОД IXcellerate и Stark Games).",
      },
      {
        kind: "legal",
        lead: "Обновили политику обработки данных (/privacy).",
        text: "Подробно и простым языком описали работу с открытыми госреестрами ЕГРЮЛ/ЕГРИП, 152-ФЗ (0 личных адресов ИП, обработка ИНН физлиц-учредителей только в памяти без сохранения в БД) и справочный характер калькулятора НДФЛ.",
      },
    ],
  },
  {
    date: "30 декабря 2026",
    version: "v1.22",
    title: "Тёплый спокойный дизайн, обновлённая карточка вакансии и граф связей компаний",
    summary:
      "Переработали визуальный язык сайта: ушли от холодной «ИИ-блеклости» к тёплой бумажной палитре, чтобы глаза не уставали при поиске работы, и сделали карточку вакансии нагляднее.",
    items: [
      {
        kind: "ux",
        lead: "Тёплая палитра и понятная иерархия в модалке вакансии.",
        text: "Вынесли зарплату и кнопку отклика на первый экран, убрали дублирующиеся бейджи, развели иконки блоков мэтча и подготовки к собеседованию и добавили прямой пункт «Избранное и отклики» в меню навигации.",
      },
      {
        kind: "new",
        lead: "Граф связанных юрлиц, проверки Роструда и госконтракты 44-ФЗ.",
        text: "На карточках вакансий и компаний теперь автоматически раскрывается наглядный граф аффилированных юрлиц (через учредителей и руководителей без раскрытия ПДн), а также проверки ГИТ/Роструда и контракты 44-ФЗ.",
      },
      {
        kind: "ux",
        lead: "«Мне повезёт» (/lucky) и кнопка «Переслать другу» в боте.",
        text: "Расширили подборку «Мне повезёт» до 10 свежих вакансий с вилками выше рынка, а в карточках @gitjobru_bot появилась удобная кнопка «Переслать другу».",
      },
    ],
  },
  {
    date: "27 декабря 2026",
    version: "v1.21",
    title: "Охватили почти весь российский IT-рынок: 420 источников и узкие инженерные ниши",
    summary:
      "Раньше на сайте было много классической разработки, но не хватало смежных и редких технических специальностей. Мы аккуратно добавили профильные каналы, чаты и сайты компаний, не превращая ленту в свалку из не-IT объявлений.",
    items: [
      {
        kind: "sources",
        lead: "Промышленная разработка и железо.",
        text: "В ленте появились вакансии по микроконтроллерам (Embedded), БПЛА, робототехнике, АСУ ТП, ПЛК и программированию станков с ЧПУ, включая отраслевые инженерные форумы.",
      },
      {
        kind: "sources",
        lead: "Смежные IT-профессии без лишнего шума.",
        text: "Добавили технических писателей, BIM и САПР (Revit, КОМПАС-3D, NanoCAD), DevRel и технических пресейлов, администраторов баз данных (DBA), сетевых инженеров, RPA и Low-Code (n8n, ELMA365, Directum), 1С и SAP, IT-поддержку, телеком, ГИС, биоинформатику и локализацию игр.",
      },
      {
        kind: "sources",
        lead: "Прямые сайты 214 российских IT-компаний.",
        text: "Подключили карьерные страницы крупных отечественных разработчиков софта, СУБД и инженерных систем - вакансии приходят напрямую от работодателей, без посредников.",
      },
    ],
  },
  {
    date: "27 декабря 2026",
    version: "v1.20",
    title: "Telegram-бот @gitjobru_bot стал намного полезнее и перестал спамить",
    summary:
      "Многие ищут работу прямо из Telegram, не заходя каждый день на сайт. Мы прокачали бота так, чтобы проверить компанию, прикинуть зарплату и найти похожие роли можно было за пару нажатий прямо в чате.",
    items: [
      {
        kind: "new",
        lead: "Проверка компании по ФНС в один клик.",
        text: "Под каждой вакансией в боте появилась кнопка «О компании (ФНС)»: за секунду покажет реальное юрлицо, возраст, выручку и наличие IT-аккредитации. Рядом - кнопка «Похожие», которая сразу подберёт 3 свежих аналога.",
      },
      {
        kind: "new",
        lead: "Живые зарплаты по команде /salary.",
        text: "Бот теперь показывает актуальные рыночные медианы по направлениям за последние 30 дней - удобно сверяться перед собеседованием.",
      },
      {
        kind: "ux",
        lead: "Умная группировка уведомлений и быстрые фильтры.",
        text: "Если по вашей подписке за раз вышло больше 3 вакансий, бот соберёт их в один аккуратный список вместо серии пушей. В настройках подписки появился переключатель «Только с вилкой», а в быстром поиске - готовые подборки «Data / AI», «Удалёнка 350к+» и «Junior».",
      },
    ],
  },
  {
    date: "27 декабря 2026",
    version: "v1.19",
    title: "Поиск понимает с полуслова, а экспресс-тест помогает оценить шансы за 2 минуты",
    summary:
      "Сделали так, чтобы поиск не обламывал из-за опечаток в раскладке, а в самой карточке вакансии можно было быстро понять непонятные термины и честно проверить себя перед откликом.",
    items: [
      {
        kind: "ux",
        lead: "Исправляем забытую раскладку на лету.",
        text: "Если случайно набрать «ишекшч» вместо «bitrix» или «знерщт» вместо «python», подсказки и лента сразу покажут нужные вакансии и предложат заменить запрос в один клик.",
      },
      {
        kind: "new",
        lead: "Экспресс-тест «Подхожу ли я?».",
        text: "В карточке вакансии можно пройти короткую проверку по реальным требованиям роли - с честными инженерными вопросами, без банальных тестов для галочки.",
      },
      {
        kind: "ux",
        lead: "Словарь на 252 IT-термина прямо в тексте.",
        text: "Сложные аббревиатуры и названия технологий подчёркнуты пунктиром: нажмите на слово, и прямо рядом откроется короткое объяснение простым языком.",
      },
      {
        kind: "fix",
        lead: "Короткие стеки ищутся без мусора.",
        text: "Запросы вроде Go, R, C, QA, AI, DBA или BIM больше не цепляют случайные слова внутри длинных текстов - выдача стала точной и на сайте, и в боте.",
      },
    ],
  },
  {
    date: "26 декабря 2026",
    version: "v1.10",
    title: "Автоматический поиск прямых вакансий и защита сайта от перегрузок",
    summary:
      "Научили систему самостоятельно находить официальные карьерные разделы компаний, о которых мы узнаём из рынка, и защитили сайт от агрессивных ботов-сборщиков.",
    items: [
      {
        kind: "sources",
        lead: "Больше прямых работодателей на автопилоте.",
        text: "Если в вакансиях встречается новая компания, система сама аккуратно проверяет, есть ли у неё открытый раздел «Карьера» на официальном сайте, и начинает забирать вакансии напрямую.",
      },
      {
        kind: "ux",
        lead: "Честный прогноз появления следующей вакансии.",
        text: "В шапке сайта теперь видно, через сколько минут обычно выходит свежая вакансия - расчёт честный и опирается на реальный ритм дня недели и времени суток.",
      },
      {
        kind: "fix",
        lead: "Стабильная работа без тормозов.",
        text: "Закрыли лазейки для агрессивных ботов, которые пытались массово скачивать сайт, - для живых людей и поисковиков всё открывается быстро и без ограничений.",
      },
    ],
  },
  {
    date: "24-25 декабря 2026",
    version: "v1.8",
    title: "Чистый первый экран, IT-аккредитация и «Персональный радар»",
    summary:
      "Убрали визуальный шум со старта, чтобы на первом экране сразу было видно главные вакансии, и добавили инструменты для тех, кто ищет работу прицельно.",
    items: [
      {
        kind: "new",
        lead: "Подсветка IT-аккредитации Минцифры.",
        text: "Теперь прямо в ленте и в карточке видно, аккредитована ли компания как IT-организация, и можно отфильтровать только такие вакансии одной кнопкой.",
      },
      {
        kind: "new",
        lead: "«Персональный радар» и заметки.",
        text: "Можно сохранить свои критерии поиска в один пресет, скрывать неинтересные вакансии, добавлять понравившиеся в избранное и сравнивать их между собой.",
      },
      {
        kind: "ux",
        lead: "Вакансии с зарплатой видно сразу.",
        text: "Карточки, где работодатель честно указал вилку, выделяются спокойным зелёным акцентом - глаз сразу цепляется за открытые предложения.",
      },
    ],
  },
  {
    date: "22-23 декабря 2026",
    version: "v1.6",
    title: "Калькулятор зарплат, пульс рынка и подбор вакансий по резюме",
    summary:
      "Добавили разделы, которые помогают не просто листать вакансии, а понимать картину рынка целиком: сколько сейчас платят, где больше спрос и какие роли подходят под ваш опыт.",
    items: [
      {
        kind: "new",
        lead: "«Сколько я стою в IT?» и «Кем стать?».",
        text: "На странице зарплат можно выбрать роль, уровень и стек - и увидеть реальную медиану по свежим вакансиям за 30 дней. А раздел «Кем стать?» показывает живой срез рынка по направлениям.",
      },
      {
        kind: "new",
        lead: "Подбор по резюме и Пульс рынка.",
        text: "Можно вставить текст резюме, чтобы быстро найти самые подходящие вакансии из базы, или заглянуть на страницу «Пульс» за цифрами по доле удалёнки, грейдам и зарплатам.",
      },
      {
        kind: "ux",
        lead: "Фильтр по оформлению и странам.",
        text: "Добавили удобный отбор по ТК РФ, ИП, самозанятости, ГПХ и B2B, а также по странам: Россия, Казахстан, Беларусь, СНГ и зарубежная удалёнка.",
      },
    ],
  },
  {
    date: "19-21 декабря 2026",
    version: "v1.3",
    title: "Проверка работодателей по ФНС, время публикации и удаление «мёртвых» вакансий",
    summary:
      "Одна из главных болей при поиске работы - устаревшие вакансии и непонятные компании. Мы сделали так, чтобы в ленте оставались только живые предложения с прозрачным фоном работодателя.",
    items: [
      {
        kind: "new",
        lead: "Автоматическая проверка компаний по ЕГРЮЛ.",
        text: "В карточке вакансии показываем реальные данные о компании: когда основана, действует ли юрлицо, финансовую устойчивость и признаки надёжности.",
      },
      {
        kind: "ux",
        lead: "Реальное время публикации и автоочистка.",
        text: "Показываем, когда вакансия действительно вышла в первоисточнике, а система каждый час проверяет ссылки и убирает в архив уже закрытые позиции.",
      },
      {
        kind: "new",
        lead: "Запуск Telegram-бота @gitjobru_bot.",
        text: "Появилась возможность настроить свой фильтр на сайте и получать новые подходящие вакансии прямо в Telegram - мгновенно, утром или вечерним дайджестом.",
      },
    ],
  },
  {
    date: "16-18 декабря 2026",
    version: "v1.0",
    title: "Запуск GitJob.ru: чистая лента IT-вакансий без дублей и воды",
    summary:
      "Стартовали с простой идеей: собрать в одном месте живые IT-вакансии и разовые заказы из профильных каналов и с сайтов компаний, убрать повторы, рекламу курсов и канцелярит.",
    items: [
      {
        kind: "new",
        lead: "Понятные описания вместо полотен текста.",
        text: "Каждая вакансия аккуратно разбирается на суть задачи, требования, условия и формат работы - без потери важных деталей и без выдумок.",
      },
      {
        kind: "fix",
        lead: "Жёсткая очистка от дублей и спама.",
        text: "Если одну и ту же вакансию опубликовали в десяти каналах, на GitJob.ru она появится только один раз. Резюме, сомнительные схемы и крипто-спам отсеиваются автоматически.",
      },
      {
        kind: "legal",
        lead: "Полностью открытый и некоммерческий проект.",
        text: "Без регистрации, без платного доступа к контактам и без скрытых трекеров. Всё, чтобы вы быстрее нашли хорошую команду.",
      },
    ],
  },
];

async function getLiveCounters(): Promise<{ total: number; sources: number; added7d: number } | null> {
  try {
    const [statsRes, pulseRes] = await Promise.all([
      fetch(`${API_INTERNAL}/api/stats`, { next: { revalidate: 300 } }),
      fetch(`${API_INTERNAL}/api/market-pulse`, { next: { revalidate: 300 } }),
    ]);
    const stats = statsRes.ok ? await statsRes.json() : null;
    const pulse = pulseRes.ok ? await pulseRes.json() : null;
    return {
      total: stats?.active_vacancies ?? 0,
      sources: stats?.active_sources ?? 420,
      added7d: pulse?.summary?.added_7d ?? pulse?.overview?.added_7d ?? pulse?.added_7d ?? stats?.added_7d ?? stats?.new_7d ?? 0,
    };
  } catch {
    return null;
  }
}

export default async function ChangelogPage() {
  const live = await getLiveCounters();

  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Что нового на GitJob.ru",
    url: "https://gitjob.ru/changelog",
    description:
      "Открытый дневник развития GitJob.ru: понятные обновления, новые источники и улучшения для соискателей.",
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(ld) }} />

      {/* Header */}
      <header className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
              Что нового на GitJob.ru
            </h1>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Обновляем каждый день
            </span>
          </div>
          <Link
            href="/"
            className="text-xs font-medium px-3 py-1.5 rounded-lg border border-neutral-300 text-neutral-700 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
          >
            ← К вакансиям
          </Link>
        </div>

        <p className="text-[15px] text-neutral-600 leading-relaxed max-w-2xl">
          Здесь мы простым человеческим языком рассказываем, что сделали на сайте и в боте и какую пользу это даёт
          вам при поиске работы. Без сложного техножаргона и воды.
        </p>

        {/* Live summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
          <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-3">
            <div className="text-[11px] font-medium text-neutral-500">Активных вакансий</div>
            <div className="text-lg sm:text-xl font-bold text-neutral-950 tabular-nums mt-0.5">
              {live ? live.total.toLocaleString("ru-RU") : "1 890+"}
            </div>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-3">
            <div className="text-[11px] font-medium text-neutral-500">Новых за неделю</div>
            <div className="text-lg sm:text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
              {live ? `+${live.added7d.toLocaleString("ru-RU")}` : "+1 100"}
            </div>
          </div>
          <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-3">
            <div className="text-[11px] font-medium text-neutral-500">Источников в работе</div>
            <div className="text-lg sm:text-xl font-bold text-neutral-950 tabular-nums mt-0.5">
              {live ? live.sources : 420}
            </div>
          </div>
          <a
            href="https://t.me/maximkulgin"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="rounded-xl border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 hover:border-neutral-900 transition-colors px-3.5 py-3 flex flex-col justify-between"
          >
            <div className="text-[11px] font-medium text-neutral-500">Есть идея или баг?</div>
            <div className="text-xs sm:text-sm font-semibold text-neutral-950 mt-1">
              Написать автору ↗
            </div>
          </a>
        </div>
      </header>

      {/* Visual timeline */}
      <div className="relative pl-5 sm:pl-7 space-y-6 before:content-[''] before:absolute before:left-[7px] sm:before:left-[9px] before:top-3 before:bottom-3 before:w-px before:bg-neutral-200">
        {RELEASES.map((rel, idx) => (
          <article key={rel.version} className="relative">
            {/* Timeline dot */}
            <span
              className={`absolute -left-5 sm:-left-7 top-6 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 border-white shadow-xs ${
                idx === 0 ? "bg-emerald-500 ring-4 ring-emerald-50" : "bg-neutral-400"
              }`}
              aria-hidden="true"
            />

            <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
              {/* Top meta row */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-neutral-950 text-white">
                  {rel.version}
                </span>
                <time className="text-xs sm:text-sm font-medium text-neutral-500">{rel.date}</time>
                {idx === 0 && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                    Свежее обновление
                  </span>
                )}
              </div>

              {/* Title + human summary */}
              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-bold text-neutral-950 leading-snug">
                  {rel.title}
                </h2>
                <p className="text-sm sm:text-[15px] text-neutral-600 leading-relaxed">
                  {rel.summary}
                </p>
              </div>

              {/* Items */}
              <ul className="space-y-3 pt-1 border-t border-neutral-100">
                {rel.items.map((it, i) => {
                  const meta = TAG_META[it.kind];
                  return (
                    <li
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-3 pt-2 first:pt-2 text-sm text-neutral-800 leading-relaxed"
                    >
                      <span
                        className={`self-start mt-0.5 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md border shrink-0 ${meta.cls}`}
                      >
                        {meta.label}
                      </span>
                      <span>
                        <strong className="font-semibold text-neutral-950">{it.lead}</strong> {it.text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </article>
        ))}
      </div>

      {/* Bottom community strip */}
      <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="font-bold text-neutral-950 text-base">Чего вам не хватает на GitJob.ru?</div>
          <p className="text-sm text-neutral-600 max-w-xl leading-relaxed">
            Заметили ошибку, хотите добавить карьерный сайт своей компании или предложить удобный фильтр - напишите
            напрямую автору проекта Максиму в Telegram. Читаю всё лично.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href="https://t.me/maximkulgin"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
          >
            Написать @maximkulgin ↗
          </a>
          <a
            href="https://t.me/bezsmuzi"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-xs font-medium hover:border-neutral-900 transition-colors"
          >
            Канал @bezsmuzi ↗
          </a>
        </div>
      </section>
    </div>
  );
}
