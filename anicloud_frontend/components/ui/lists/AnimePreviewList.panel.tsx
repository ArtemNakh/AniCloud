import { AnimeItem } from "@/app/page";
import { useEffect, useRef, useState } from "react";
import AnimePreview from "../panels/AnimePreview.panel";

type NewAnimePreviewProps = {
  newAnime: AnimeItem[];
};

export default function AnimePreviewList({ newAnime }: NewAnimePreviewProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el || isPaused) return;

    const timer = window.setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;

      const step = Math.max(180, Math.round(el.clientWidth * 0.6));
      const nextLeft = el.scrollLeft + step;

      if (el.scrollLeft >= maxScroll - 2) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollTo({
          left: Math.min(nextLeft, maxScroll),
          behavior: "smooth",
        });
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [newAnime.length, isPaused]);

  return (
    <div className="px-5">
      <ul
        ref={listRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
        className="flex gap-4 overflow-x-scroll scrollbar-none [&::-webkit-scrollbar]:hidden"
      >
        {newAnime.map((item) => (
          <li key={item.id}>
            <AnimePreview item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
