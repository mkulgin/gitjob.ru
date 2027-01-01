import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "О проекте gitjob.ru и правовая информация",
  description:
    "Как работает открытый некоммерческий IT-агрегатор gitjob.ru: мы не парсим hh.ru и Авито, ищем прямой найм в открытых каналах и на сайтах компаний, не храним оригиналы текстов, соблюдаем ГК РФ ч. 4, 149-ФЗ, 152-ФЗ и удаляем публикации за 24 часа.",
  alternates: { canonical: "https://gitjob.ru/about" },
  openGraph: {
    title: "О проекте gitjob.ru и правовая информация",
    description:
      "Открытый некоммерческий IT-агрегатор прямого найма: правовая база (ГК РФ, 149-ФЗ, 152-ФЗ), отсутствие парсинга hh.ru/Авито, удаление оригиналов и Notice & Takedown за 24 часа.",
    url: "https://gitjob.ru/about",
    siteName: "gitjob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl space-y-6 text-[15px] sm:text-[16px] leading-[1.68] text-neutral-700">
      <div className="space-y-2 pb-5 border-b border-neutral-200">
        <Link href="/" className="inline-block text-xs text-neutral-600 hover:text-black underline underline-offset-4">
          ← Все вакансии
        </Link>
        <div className="text-xs font-mono uppercase tracking-wider text-neutral-500 pt-1">
          Некоммерческий открытый IT-агрегатор · Информационно-навигационный сервис
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          О проекте gitjob.ru и правовая информация
        </h1>
        <p className="text-sm text-neutral-600">
          Честно, подробно и понятным языком рассказываем, откуда берутся вакансии, почему мы принципиально не трогаем крупные джоб-борды, на какие законы РФ и судебную практику опираемся и как быстро удалить любую карточку.
        </p>
        <p className="text-xs text-neutral-500">Редакция от 31 декабря 2026 года</p>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2">
        <div className="text-xs font-mono uppercase tracking-wider text-neutral-500 font-semibold">
          От автора проекта
        </div>
        <p className="text-sm text-neutral-800 leading-relaxed">
          Привет! Меня зовут <strong>Максим Кульгин</strong>, я автор gitjob.ru. Это мой личный полностью некоммерческий проект - я делаю его без рекламы, без платных размещений и без монетизации, чтобы помочь нашему IT-сообществу быстрее находить живую работу напрямую от команд, без шума и платных барьеров.
        </p>
        <p className="text-sm text-neutral-800 leading-relaxed">
          Если у вас есть вопросы по проекту, идеи, обратная связь или вы просто хотите что-то обсудить - пишите мне напрямую в Telegram:{" "}
          <a
            href="https://t.me/maximkulgin"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="font-semibold text-neutral-950 underline underline-offset-4 hover:text-black"
          >
            @maximkulgin ↗
          </a>{" "}
          (также веду канал про ИТ-бизнес{" "}
          <a
            href="https://t.me/bezsmuzi"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="font-semibold text-neutral-950 underline underline-offset-4 hover:text-black"
          >
            @bezsmuzi ↗
          </a>, а исходный код проекта открыт для прозрачности и аудита на{" "}
          <a
            href="https://github.com/mkulgin/gitjob.ru"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-neutral-950 underline underline-offset-4 hover:text-black"
          >
            GitHub ↗
          </a>).
        </p>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 space-y-2.5">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          Откуда берутся вакансии и в чём наш главный принцип
        </h2>
        <p>
          Мы делаем ставку на <strong>прямой найм</strong> - когда сами IT-команды, основатели, тимлиды и HR публикуют открытые позиции у себя. Сервис бережно находит свежие IT-вакансии, инженерные и смежные около-IT позиции (ИБ и GRC/КИИ, сети, ЦОД, СКС/ВОЛС, робототехника, встраиваемые системы, AI-тренеры/RLHF, WMS/TMS/EDI, FinOps/ITAM, ИТ-наставники и код-ревьюеры) и разовые задачи в <strong>250+ открытых Telegram-каналах и профильных IT-чатах</strong> разных сообществ, а также на <strong>155+ официальных карьерных сайтах и открытых ATS-витринах прямых работодателей РФ и СНГ</strong> (Яндекс, Сбер, Т-Банк, Ozon, Авито Тех, ВкусВилл Тех, 2ГИС, Selectel, Lamoda, РТК-Солар, КРОК, НЛМК-ИТ, НСПК, InfoWatch, Инфосистемы Джет, SimbirSoft, Lesta Games, Kaspi.kz, Kolesa Group, Uzum, Островок, открытые витрины Huntflow, Greenhouse, Ashby, Хабр Карьера и др.).
        </p>
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs sm:text-sm text-neutral-800 space-y-1">
          <div className="font-semibold text-neutral-950">
            Мы НЕ парсим hh.ru, Авито Работа, SuperJob и другие крупные классифайды
          </div>
          <p className="leading-relaxed">
            <strong>gitjob.ru принципиально не собирает и не извлекает базы вакансий или резюме с крупных коммерческих площадок</strong> (HeadHunter / hh.ru, Авито Работа, SuperJob, Работа.ру, Zarplata.ru и аналогичных классифайдов). Мы уважаем права изготовителей коммерческих баз данных (ст. 1333-1335.1 ГК РФ) и правила этих платформ. Если в ленте изредка встречается ссылка на hh.ru - это означает только то, что сам работодатель или рекрутер опубликовал эту ссылку в открытом Telegram-чате или канале, а не результат обхода сайта площадки.
          </p>
        </div>
        <p>
          Охватываем рынок России, дружественных стран СНГ (Беларусь, Казахстан, Узбекистан, Армения и др.) и удалённую или релокационную работу для русскоязычных IT-специалистов с поддержкой рублёвых, международных и локальных валют.
        </p>
        <p>
          Бесплатно и без регистрации работают{" "}
          <Link href="/check" className="text-neutral-950 underline underline-offset-4 hover:text-black">проверка и сравнение любых работодателей РФ и ИП по ФНС и судам</Link>,{" "}
          <Link href="/map" className="text-neutral-950 underline underline-offset-4 hover:text-black">живая карта вакансий России</Link>,{" "}
          <Link href="/salary" className="text-neutral-950 underline underline-offset-4 hover:text-black">калькулятор вилок и НДФЛ 13%-22%</Link>,{" "}
          <Link href="/career" className="text-neutral-950 underline underline-offset-4 hover:text-black">навигатор «Кем стать?»</Link>,{" "}
          <Link href="/glossary" className="text-neutral-950 underline underline-offset-4 hover:text-black">словарь IT-терминов</Link>,{" "}
          <Link href="/hiring-now" className="text-neutral-950 underline underline-offset-4 hover:text-black">рейтинг активно нанимающих компаний</Link>,{" "}
          <Link href="/match" className="text-neutral-950 underline underline-offset-4 hover:text-black">подбор по опыту / Git-профилю</Link>,{" "}
          <Link href="/lucky" className="text-neutral-950 underline underline-offset-4 hover:text-black">случайный подбор позиций выше рынка «Мне повезёт»</Link>,{" "}
          <Link href="/for-companies" className="text-neutral-950 underline underline-offset-4 hover:text-black">бесплатное подключение карьерных сайтов для компаний</Link>{" "}
          и Telegram-бот{" "}
          <a href="https://t.me/gitjobru_bot" target="_blank" rel="nofollow noopener noreferrer" className="text-neutral-950 underline underline-offset-4 hover:text-black">
            @gitjobru_bot ↗
          </a>.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          1. Статус проекта, автор и отсутствие коммерческой монетизации
        </h2>
        <p>
          <strong>gitjob.ru</strong> - личный открытый некоммерческий информационно-навигационный проект (автор и оператор - <strong>Максим Кульгин</strong>, физическое лицо, г. Санкт-Петербург), созданный для помощи IT-специалистам в поиске работы и проектных задач. Сервис полностью бесплатен для кандидатов и компаний, не продаёт доступ к базе, не берёт комиссий, не размещает баннерную рекламу и не продаёт приоритет в выдаче вакансий. В ленте могут встречаться информационные карточки собственных проектов автора и Telegram-канала проекта, а при показе партнёрских образовательных курсов (например, в подсказках к мини-квизу «Подхожу ли я?») они всегда явно маркируются пометкой «Реклама», наименованием и ИНН рекламодателя и токеном <code>erid</code> в соответствии со <strong>ст. 18.1 ФЗ от 13.03.2006 № 38-ФЗ «О рекламе»</strong>.
        </p>
        <p>
          Инструмент{" "}
          <Link href="/lucky" className="text-neutral-950 underline underline-offset-4 hover:text-black">«Мне повезёт»</Link>{" "}
          является бесплатным информационно-навигационным сервисом случайного выбора среди открытых IT-вакансий с указанной зарплатой выше рыночной медианы. Он <strong>не является лотереей, стимулирующим мероприятием или азартной игрой</strong> (ФЗ от 11.11.2003 № 138-ФЗ «О лотереях», ФЗ от 29.12.2006 № 244-ФЗ), не предполагает призов, ставок или платного продвижения отдельных работодателей. Сервис не применяет скрытых рекомендательных технологий на основе профилирования пользователей (ст. 10.2-2 ФЗ № 149-ФЗ) - подбор по резюме (<code>/match</code>), фильтры и справочные шпаргалки к собеседованию работают исключительно по явному запросу пользователя и носят справочно-информационный характер.
        </p>
        <p>
          <strong>gitjob.ru не является работодателем, кадровым агентством или СМИ</strong> (Закон РФ от 27.12.1991 № 2124-1 «О средствах массовой информации»). Мы не участвуем в процессе найма и не можем гарантировать достоверность всех сведений на сторонних площадках. Пожалуйста, проверяйте условия напрямую у работодателя перед откликом (поможет наш{" "}
          <Link href="/guide/scam-alert" className="text-neutral-950 underline underline-offset-4 hover:text-black">
            чек-лист защиты от скама
          </Link>).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          2. Правовая база РФ: авторское право, факты, базы данных и судебная практика
        </h2>
        <p>
          Мы проектировали архитектуру gitjob.ru вместе с пониманием российского IT-права, чтобы сервис работал добросовестно, прозрачно и не создавал рисков для правообладателей и площадок. Вот на какие нормы и правовые позиции мы опираемся:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Факты о вакансии не охраняются авторским правом (п. 5 и пп. 4 п. 6 ст. 1259 ГК РФ):</strong> должность, стек технологий, вилка зарплаты, город, формат работы (удалёнка/офис) и объективные условия найма относятся к фактам и сообщениям информационного характера, которые по закону не являются объектами авторских прав.
          </li>
          <li>
            <strong>Свободное использование общедоступной информации (ст. 7 Федерального закона от 27.07.2006 № 149-ФЗ «Об информации, информационных технологиях и о защите информации»):</strong> общедоступная информация, размещённая работодателями в открытом доступе для привлечения кандидатов, может использоваться с соблюдением требований федеральных законов.
          </li>
          <li>
            <strong>Информационное цитирование и обязательная ссылка на источник (пп. 1 п. 1 ст. 1274 ГК РФ и п. 98 Постановления Пленума Верховного Суда РФ от 23.04.2019 № 10):</strong> мы не перепечатываем чужие тексты целиком, а формируем короткую самостоятельную фактологическую карточку-аннотацию и в каждой карточке даём прямую активную ссылку на первоисточник, возвращая целевой трафик автору объявления.
          </li>
          <li>
            <strong>Уважение смежных прав изготовителя базы данных и судебной практики (ст. 1333, 1334, 1335.1 ГК РФ; практика Суда по интеллектуальным правам и дело «ВКонтакте» против «Дабл» № А40-18827/2017):</strong> российская судебная практика строго защищает коммерческие базы данных от извлечения существенной части материалов и обхода пользовательских соглашений. Именно поэтому мы <strong>не парсим</strong> базы hh.ru, Авито, SuperJob и других агрегаторов, не выгружаем массовые каталоги резюме и работаем исключительно с открытыми публикациями прямых работодателей и публичными сообществами.
          </li>
          <li>
            <strong>Запрет обхода технических средств защиты (ст. 1299 ГК РФ):</strong> мы строго соблюдаем <code>robots.txt</code>, <strong>не используем stealth / undetected-решения</strong> и никогда не обходим WAF, антибот-фильтры, капчи (CAPTCHA), ответы <code>403 Forbidden</code>, авторизацию или paywall.
          </li>
        </ul>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-emerald-950 font-semibold">
            Как мы перерабатываем и удаляем оригиналы (жизненный цикл данных)
          </div>
          <p className="text-xs sm:text-sm text-neutral-800">
            Мы <strong>не храним оригинальные тексты чужих публикаций</strong> в нашей базе и не создаём зеркало чужих объявлений. Всё устроено максимально чисто:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-800">
            <li>
              <strong>Временный буфер и глубокая переработка:</strong> при получении открытой публикации алгоритм извлекает только структурированные факты (роль, стек, грейд, вилку, формат, город) и собирает собственную короткую редакционную карточку понятным живым языком.
            </li>
            <li>
              <strong>Немедленное затирание оригинала при публикации:</strong> в ту же секунду, когда карточка опубликована, исходный текст объявления в служебной таблице <strong>безвозвратно затирается на маркер <code>[purged]</code></strong>. В базе остаётся только технический идентификатор и ссылка на первоисточник - чтобы не допустить дублей.
            </li>
            <li>
              <strong>Автоочистка отклонённых записей:</strong> тексты постов, не прошедших фильтр (не IT, дубль, реклама, истёкший срок), автоматически затираются на <code>[purged]</code> не позднее чем через <strong>24 часа</strong>, а сами служебные строки удаляются из БД через <strong>30 дней</strong>.
            </li>
            <li>
              <strong>Автоснятие закрытых вакансий:</strong> регулярная проверка доступности (liveness check) автоматически снимает с витрины карточки, которые работодатель уже закрыл или удалил на своём сайте, а общий срок жизни карточки ограничен по времени, чтобы в ленте оставались только свежие предложения.
            </li>
          </ol>
        </div>

        <p>
          <strong>Бережная адаптивная частота обхода:</strong> лёгкие открытые HTTP/JSON-страницы прямых работодателей опрашиваются с учётом реальной активности и времени суток (в рабочие часы будней в среднем 1 раз в 15-60 минут, вечером и в выходные реже, а ночью с 00:00 до 08:00 МСК частота снижается в 3 раза); открытые JS-SPA страницы рендерятся стандартным браузерным движком с открытым <code>User-Agent</code> последовательно в один поток не чаще <strong>1 раза в 2-4 часа</strong> и полностью отключаются в ночное время, без нагрузки на серверы компаний.
        </p>

        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 space-y-2.5 my-3">
          <div className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
            Как представляется наш робот и как его заблокировать в robots.txt
          </div>
          <p className="text-xs sm:text-sm text-neutral-700">
            Наш индексатор открыто представляется именем <strong className="font-mono text-neutral-950">GitJobBot</strong> и передаёт ссылку на эту страницу в заголовке <code>User-Agent</code>:
          </p>
          <div className="space-y-1.5 font-mono text-[11px] sm:text-xs bg-white border border-neutral-200 rounded-lg p-3 text-neutral-800 overflow-x-auto">
            <div><span className="text-neutral-400"># HTTP / JSON:</span> Mozilla/5.0 (compatible; GitJobBot/1.0; +https://gitjob.ru/about)</div>
            <div><span className="text-neutral-400"># JS-SPA:</span> Mozilla/5.0 (...) Chrome/131.0.0.0 Safari/537.36 (compatible; GitJobBot/1.0; +https://gitjob.ru/about)</div>
          </div>
          <p className="text-xs sm:text-sm text-neutral-700">
            Если вы не хотите, чтобы <strong>GitJobBot</strong> заходил на ваш сайт или в раздел вакансий, просто добавьте в файл <code>robots.txt</code> одно из правил ниже - робот проверяет <code>robots.txt</code> перед каждым обходом и сразу прекратит индексацию:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
            <div className="bg-white border border-neutral-200 rounded-lg p-3">
              <div className="text-[11px] text-neutral-400 mb-1"># Запретить обход всего сайта</div>
              <pre className="text-neutral-900 whitespace-pre-wrap">{"User-agent: GitJobBot\nDisallow: /"}</pre>
            </div>
            <div className="bg-white border border-neutral-200 rounded-lg p-3">
              <div className="text-[11px] text-neutral-400 mb-1"># Запретить только раздел вакансий</div>
              <pre className="text-neutral-900 whitespace-pre-wrap">{"User-agent: GitJobBot\nDisallow: /vacancies/\nDisallow: /career/"}</pre>
            </div>
          </div>
          <p className="text-xs text-neutral-500">
            Также можно в любой момент написать на <a href="mailto:abuse@gitjob.ru" className="text-neutral-900 underline underline-offset-2">abuse@gitjob.ru</a> - мы вручную внесём домен или канал в постоянный стоп-лист и удалим уже опубликованные карточки в течение 24 часов.
          </p>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          3. Персональные данные (152-ФЗ) и локализация в РФ
        </h2>
        <p>
          Сервис соблюдает требования Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных». На <strong>gitjob.ru</strong> нет регистрации, личных кабинетов и хранения резюме пользователей. Все пользовательские настройки (фильтры, избранное, отметки об откликах и скрытые карточки) хранятся только локально в вашем браузере (<code>localStorage</code> / <code>cookie</code>).
        </p>
        <p>
          В инструменте{" "}
          <Link href="/match" className="text-neutral-950 underline underline-offset-4 hover:text-black">подбора по резюме / Git</Link>{" "}
          введённый текст используется только в оперативной памяти для разового расчёта векторного сходства и нигде не сохраняется. В соответствии со <strong>ст. 10.1 152-ФЗ</strong> мы не собираем и не распространяем личные данные физлиц: личные номера телефонов, личные почты и ФИО рекрутеров не публикуются - приводятся только открытые корпоративные контакты или ссылка на первоисточник.
        </p>
        <p>
          На сайте <strong>отключены Вебвизор и карта кликов</strong>; базовый счётчик Яндекс.Метрики используется только для обезличенной статистики посещаемости (обработка в РФ). Подробнее - в{" "}
          <Link href="/privacy" className="text-neutral-950 underline underline-offset-4 hover:text-black">
            Политике обработки персональных данных
          </Link>.
        </p>
        <p>
          <strong>Локализация баз данных в РФ (ч. 5 ст. 18 152-ФЗ):</strong> все серверы и базы данных проекта физически находятся на территории Российской Федерации - в дата-центре <strong>Selectel</strong> и на серверной площадке в Санкт-Петербурге.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          4. Товарные знаки, открытые государственные реестры и деловая репутация
        </h2>
        <p>
          Все товарные знаки, логотипы и названия компаний принадлежат их законным правообладателям и указываются исключительно в информационно-номинативных целях - чтобы кандидат видел, какая компания открыла вакансию (<strong>ст. 1484 ГК РФ</strong>, правовые позиции Постановления Пленума ВС РФ от 23.04.2019 № 10). Упоминание бренда не означает партнёрства, спонсорства или одобрения со стороны компании.
        </p>
        <p>
          Чтобы кандидат мог спокойно проверить работодателя до отклика, в карточках компаний показываются справочные сведения исключительно о <strong>юридических лицах</strong> из официальных открытых государственных реестров РФ:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>ЕГРЮЛ и ГИР БО (ФНС России):</strong> ИНН, ОГРН, год регистрации, ОКВЭД, статус юрлица, среднесписочная численность, годовая выручка и прибыль за несколько лет, категория МСП и действующие гослицензии (<strong>ст. 6 ФЗ от 08.08.2001 № 129-ФЗ</strong> и <strong>пп. 1 п. 1 ст. 102 НК РФ</strong> о сведениях, не составляющих налоговую тайну).
          </li>
          <li>
            <strong>Реестр ИТ-аккредитации Минцифры России:</strong> открытый статус государственной аккредитации ИТ-организации.
          </li>
          <li>
            <strong>Корпоративные связи юрлиц (граф группы компаний):</strong> учредители и связанные организации - показываются <strong>строго только юридические лица</strong>, без публикации ФИО физических лиц (<strong>ст. 10.1 ФЗ № 152-ФЗ</strong>).
          </li>
          <li>
            <strong>Картотека арбитражных дел (КАД Арбитр):</strong> сводка открытых арбитражных дел с участием юрлица в роли ответчика и прямые ссылки на карточки дел на <code>kad.arbitr.ru</code> (<strong>ст. 15 ФЗ от 22.12.2008 № 262-ФЗ</strong> «Об обеспечении доступа к информации о деятельности судов в РФ»).
          </li>
          <li>
            <strong>ФССП, ЕФРСБ, РНП ФАС и реестры ЦБ РФ:</strong> открытые сведения о непогашенных исполнительных производствах юрлиц (<strong>ст. 6.1 ФЗ от 02.10.2007 № 229-ФЗ</strong>), сообщениях о банкротстве в ЕФРСБ (<strong>ст. 28 ФЗ от 26.10.2002 № 127-ФЗ</strong>), реестре недобросовестных поставщиков (<strong>ст. 104 ФЗ № 44-ФЗ</strong>, <strong>ст. 5 ФЗ № 223-ФЗ</strong>) и открытых предупреждениях Банка России.
          </li>
        </ul>
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs sm:text-sm text-neutral-700 space-y-1.5">
          <div className="font-semibold text-neutral-950">
            Важное пояснение о точности данных и деловой репутации (ст. 152 ГК РФ)
          </div>
          <p className="leading-relaxed">
            Все сведения из государственных реестров воспроизводятся <strong>фактологически, без субъективных оценок</strong>, и носят исключительно справочный характер. Наличие арбитражных споров или отдельных записей в реестрах для работающего бизнеса часто является обычной хозяйственной практикой и <strong>не является утверждением о недобросовестности, ненадёжности или неплатёжеспособности компании</strong>.
          </p>
          <p className="leading-relaxed">
            Для бережной работы с открытыми источниками данные кэшируются на срок от 30 до 180 дней, поэтому к моменту просмотра конкретное дело или исполнительное производство уже могло быть закрыто, оплачено или оспорено. Всегда сверяйте актуальный статус по прямым ссылкам в официальных первоисточниках (<code>egrul.nalog.ru</code>, <code>kad.arbitr.ru</code>, <code>bo.nalog.ru</code>, <code>fssp.gov.ru</code>). Если вы представитель компании и видите устаревшую запись в кэше - напишите на{" "}
            <a href="mailto:abuse@gitjob.ru" className="text-neutral-950 underline underline-offset-2">
              abuse@gitjob.ru
            </a>
            , мы вне очереди обновим данные в течение 24 часов.
          </p>
        </div>
        <p>
          Справочные адреса офисов и географические точки городов на <Link href="/map" className="text-neutral-950 underline underline-offset-4 hover:text-black">карте вакансий</Link> (картографический контур основан на открытых данных общественного достояния Natural Earth, Public Domain) носят справочный характер для удобства навигации и могут отличаться от фактического места работы - всегда уточняйте детали у работодателя.
        </p>
      </section>

      <section className="p-5 rounded-xl border border-neutral-200 bg-white space-y-2">
        <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
          5. Быстрое удаление публикаций и стоп-лист (Notice &amp; Takedown)
        </h2>
        <p>
          Мы действуем добросовестно в духе правил об информационном посреднике (<strong>ст. 1253.1 ГК РФ</strong>, <strong>ст. 15.7 ФЗ № 149-ФЗ</strong> и <strong>ст. 21 152-ФЗ</strong>). Если вы представитель компании, администратор Telegram-канала или чата, правообладатель или владелец контакта и хотите удалить карточку либо полностью исключить ваш сайт/канал из индексации - просто напишите нам:
        </p>
        <p className="font-mono text-neutral-950 font-semibold text-base">
          <a href="mailto:abuse@gitjob.ru" className="underline underline-offset-4">
            abuse@gitjob.ru
          </a>
        </p>
        <p className="text-xs text-neutral-500">
          Укажите ссылку на карточку на gitjob.ru или адрес источника - мы удалим публикацию и при необходимости внесём источник в постоянный стоп-лист в течение 24 часов, спокойно, уважительно и без лишней бюрократии.
        </p>
      </section>

      <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-center gap-4 text-xs text-neutral-600">
        <Link href="/" className="text-neutral-950 font-medium underline underline-offset-4">
          ← Все вакансии
        </Link>
        <Link href="/privacy" className="hover:text-black underline underline-offset-4">
          Политика обработки ПДн
        </Link>
        <Link href="/for-companies" className="hover:text-black underline underline-offset-4">
          Для компаний
        </Link>
        <Link href="/hackers" className="hover:text-black underline underline-offset-4">
          Исследователям безопасности
        </Link>
      </div>
    </div>
  );
}
