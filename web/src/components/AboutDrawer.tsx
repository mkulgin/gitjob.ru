"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function AboutDrawer() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center text-sm text-neutral-700 hover:text-black underline underline-offset-4 py-1 cursor-pointer"
      >
        Откуда вакансии и правовая информация
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog" aria-modal="true" aria-labelledby="about-drawer-title" className="w-full max-w-2xl bg-white h-full overflow-y-auto p-5 pb-12 sm:p-10 sm:border-l sm:border-black text-sm leading-relaxed text-neutral-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-black/15">
              <div>
                <h2 id="about-drawer-title" className="text-xl sm:text-2xl font-semibold text-black">
                  О проекте gitjob.ru и правовая информация
                </h2>
                <p className="text-xs font-mono text-neutral-500 mt-1">
                  Некоммерческий открытый IT-агрегатор · Информационно-навигационный сервис
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-2xl leading-none px-2 text-neutral-500 hover:text-black cursor-pointer"
                aria-label="Закрыть"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-950 font-semibold">
                  Откуда берутся вакансии и как это работает
                </h3>
                <p className="text-sm text-neutral-700">
                  Мы автоматически собираем свежие IT-вакансии и разовые заказы из открытых Telegram-каналов и с официальных карьерных сайтов компаний (Яндекс, Сбер, Ozon, 2ГИС, Островок, КРОК, Хабр Карьера и др.).
                </p>
                <p className="text-sm text-neutral-700">
                  Текст оригинала не подменяем - ИИ используется только для короткой фактологической выжимки и отсева дублей, рекламы и спама. В каждой карточке всегда есть прямая ссылка на первоисточник.
                </p>
              </section>
              <section>
                <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-2">
                  1. Цель и некоммерческий статус
                </h3>
                <p>
                  <strong>gitjob.ru</strong> - это личный открытый некоммерческий проект (автор - <strong>Максим Кульгин</strong>, г. Санкт-Петербург), созданный для помощи IT-специалистам в поиске работы и проектных задач. Сервис полностью бесплатен для соискателей и работодателей, не монетизируется, не продаёт доступ к базе, не размещает платную рекламу и не взимает комиссий.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-2">
                  2. Авторское право и цитирование (ст. 1259, 1274 ГК РФ)
                </h3>
                <p>
                  Мы уважаем права авторов, редакций и площадок-источников. Проект <strong>не копирует и не воспроизводит</strong> исходные тексты объявлений: из открытых публикаций извлекаются исключительно общедоступные факты (название роли, стек технологий, формат работы, город, ориентиры по задачам и условиям), которые приводятся к единому краткому информационному виду.
                </p>
                <p className="mt-2">
                  Каждая карточка содержит обязательную прямую ссылку на первоисточник (карьерную страницу компании или исходный Telegram-канал), направляя бесплатный целевой трафик непосредственно работодателю.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-2">
                  3. Персональные данные (152-ФЗ)
                </h3>
                <p>
                  На <strong>gitjob.ru</strong> отсутствует регистрация, личные кабинеты и сбор резюме. Все пользовательские настройки (фильтры, сохранённые вакансии, отметки об откликах и скрытые карточки) хранятся исключительно локально в браузере пользователя (<code>localStorage</code> / <code>cookie</code>) и не передаются на сервер.
                </p>
                <p className="mt-2">
                  Деловые контакты для отклика приводятся исключительно из общедоступных публикаций, размещённых работодателями или их представителями для неограниченного круга лиц.
                </p>
                <p className="mt-2">
                  Мы не следим и не собираемся следить за людьми: на сайте <strong>отключены Вебвизор и карта кликов</strong>. Базовый счётчик <strong>Яндекс Метрика</strong> используется исключительно для обезличенного подсчёта посещаемости (данные обрабатываются на серверах в РФ).
                </p>
                <p className="mt-2">
                  <strong>Локализация инфраструктуры в РФ:</strong> все серверы и базы данных проекта физически размещены на территории Российской Федерации - в дата-центре <strong>Selectel</strong> и на серверной площадке в Санкт-Петербурге.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-2">
                  4. Товарные знаки и справочные данные ФНС
                </h3>
                <p>
                  Все товарные знаки, названия компаний и брендов принадлежат их законным правообладателям и указываются исключительно в информационных целях для идентификации работодателя, не подразумевая партнёрства, аффилированности или одобрения со стороны правообладателей. Справочные сведения о юридических лицах (ИНН, год регистрации, ОКВЭД, среднесписочная численность и финансовые показатели) формируются на основе открытых данных ФНС РФ (ЕГРЮЛ / ГИР БО), носят ознакомительный характер и не являются оценкой надёжности компании.
                </p>
              </section>

              <section className="p-4 rounded-xl border border-neutral-200">
                <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-2">
                  5. Удаление публикаций и исключение источников (Notice &amp; Takedown)
                </h3>
                <p>
                  Если вы являетесь представителем компании, администратором Telegram-канала, правообладателем или владельцем указанного контакта и хотите удалить конкретную карточку либо полностью исключить ваш источник из индексации - напишите нам:
                </p>
                <p className="mt-2 font-mono text-black font-semibold">
                  <a href="mailto:abuse@gitjob.ru" className="underline underline-offset-4">
                    abuse@gitjob.ru
                  </a>
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                  Укажите ссылку на карточку на gitjob.ru или адрес источника - мы оперативно удалим публикацию и при необходимости внесём источник в стоп-лист без лишних формальностей.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
