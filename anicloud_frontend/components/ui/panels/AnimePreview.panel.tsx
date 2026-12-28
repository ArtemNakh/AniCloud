import { AnimeItem } from "@/app/page";
import Link from "next/link";

type AnimePreviewProps = {
  item: AnimeItem;
  className?: string;
};

export default function AnimePreview({
  item,
  className = "w-40",
}: AnimePreviewProps) {
  return (
    <Link href={`title/${item.id}`} className={`group flex flex-col transition-opacity duration-200 hover:opacity-70  ${className}`}>
      <div className="w-full aspect-2/3 bg-amber-200 rounded  overflow-hidden"></div>
      <span className="mt-1 w-full text-center text-gray-100 text-lg">
        {item.title}
      </span>
    </Link>
  );
}
