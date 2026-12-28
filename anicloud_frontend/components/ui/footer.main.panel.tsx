import Link from "next/link";

const NAV_LINKS = [
  { label: "Anime", href: "/anime" },
  { label: "Dorami", href: "/dorames" },
  { label: "Anime films", href: "/anime-films" },
];

export default function FooterMain() {
  return (
    <footer className="w-full border-t border-white/10 bg-[#171d29] text-slate-400">
      <div className="mx-auto max-w-6xl px-6 py-12">
        {/* Верхня частина: логотип, розділи, контакти */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          {/* Колонка 1: Логотип і опис */}
          <div className="flex flex-col items-start gap-4">
            <Link
              href="/"
              className="inline-block rounded-lg bg-[#05b459] px-5 py-2.5 text-xl font-extrabold tracking-wide text-white transition-opacity hover:opacity-90"
            >
              LORDFILM
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-slate-400">
              The #1 online cinema. Watch movies in HD quality for free.
            </p>
          </div>

          {/* Колонка 2: Розділи */}
          <div>
            <h3 className="mb-5 text-sm font-semibold text-white">Sections</h3>
            <ul className="flex flex-col gap-3.5 text-sm">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Колонка 3: Контакти */}
          <div>
            <h3 className="mb-5 text-sm font-semibold text-white">Contacts</h3>
            <ul className="flex flex-col gap-3.5 text-sm">
              <li>
                <a
                  href="mailto:info@lordfilm.ru"
                  className="inline-flex items-center gap-3 transition-colors hover:text-white"
                >
                  <svg
                    className="h-4 w-4 shrink-0 text-[#05b459]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span>info@lordfilm.com</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+*********"
                  className="inline-flex items-center gap-3 transition-colors hover:text-white"
                >
                  <svg
                    className="h-4 w-4 shrink-0 text-[#05b459]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>+************</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-3">
                <svg
                  className="h-4 w-4 shrink-0 text-[#05b459]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>м. ********* , вул. **********, б. **</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Нижня частина: копірайт */}
        <div className="mt-8 border-t border-white/10 pt-6 text-center text-xs text-slate-400">
          © 2026-2027 LordFilm. Усі права захищені.
        </div>
      </div>
    </footer>
  );
}
