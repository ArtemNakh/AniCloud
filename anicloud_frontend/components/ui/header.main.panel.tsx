import Image from "next/image";

export default function HeaderMainPanel() {
  return (
    <div className="w-full h-15 border border-gray-800 flex items-center overscroll-none">
      <div className="ml-3 flex items-center justify-center w-10 h-10">
        <Image
          src="/ListMain.svg"
          alt="Logo"
          width={40}
          height={40}
          className="brightness-0 invert"
        />
      </div>

      <label className="ml-3 text-amber-100 px-2 py-1 bg-linear-to-r from-[#00c751] via-[#00af5e] to-[#009a65] rounded-xl border border-[#02c959] font-bold text-2xl">
        AniCloud
      </label>
      <div className="ml-auto mr-3 text-amber-50">
        <Image
          src="/User.svg"
          alt="Logo"
          width={40}
          height={40}
          className="brightness-0 invert"
        />
      </div>
    </div>
  );
}
