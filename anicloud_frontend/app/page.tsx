"use client";
import HeaderMainPanel from "@/components/ui/header.main.panel";
import AnimePreviewList from "@/components/ui/lists/AnimePreviewList.panel";
import { useState } from "react";
import AnimePreview from "@/components/ui/panels/AnimePreview.panel";
import FooterMain from "@/components/ui/footer.main.panel";

export type AnimeItem = {
  id: number;
  title: string;
};
const STATIC_ANIME: AnimeItem[] = [
  { id: 1, title: "Frieren" },
  { id: 2, title: "Attack on Titan" },
  { id: 3, title: "Jujutsu Kaisen" },
  { id: 4, title: "Frieren" },
  { id: 5, title: "Attack on Titan" },
  { id: 6, title: "Jujutsu Kaisen" },
  { id: 7, title: "Frieren" },
  { id: 8, title: "Attack on Titan" },
  { id: 9, title: "Jujutsu Kaisen" },
  { id: 10, title: "Frieren" },
  { id: 11, title: "Attack on Titan" },
  { id: 12, title: "Jujutsu Kaisen" },
];

export default function Home() {
  const [animeList, setAnimeLust] = useState<AnimeItem[]>(STATIC_ANIME);

  const handleLoadMore = async () => {
    try {
      console.log("request for  gettion more anime");
    } catch (err) {
      console.log(`err getting more anime:${err}`);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#181e2c]">
      {/* header */}
      <HeaderMainPanel />

      {/* body */}
      <div className="w-full min-h-fit ">
        <div className="px-35 mb-5">
          <span className="text-gray-300 block ml-5 my-3 text-lg">
            New Anime
          </span>

          <AnimePreviewList newAnime={STATIC_ANIME} />
        </div>

        {/* контент */}
        <div className="flex flex-col pt-5  bg-linear-to-r from-[#2b3447] via-[#131a29] to-[#0b0f18]">
          <div className="pt-5 px-40 ">
            <span className="block w-full text-white text-center text-2xl mb-8 font-serif font-bold">
              Newest arrivals
            </span>
            <ul className="flex flex-wrap gap-5 justify-center items-center">
              {animeList.map((item) => (
                <li key={item.id}>
                  <AnimePreview item={item} className="w-60" />
                </li>
              ))}
            </ul>
            <button className="block group transition-opacity duration-200 hover:opacity-70  mx-auto py-2 px-4 my-5  border rounded-3xl bg-[#152d2d] text-gray-300">
              Load more?
            </button>
          </div>
        </div>
      </div>
      {/* footer */}
      <FooterMain/>
      {/* <div className="w-full min-h-40 bg-amber-100">footer</div> */}
    </div>
  );
}
