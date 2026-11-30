import mark from "../assets/logo-mark.png";
import word from "../assets/logo-word.png";

export default function Logo({ big = false }: { big?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <img
        src={mark}
        alt=""
        className={`w-auto ${big ? "h-14" : "h-8"}`}
        draggable={false}
      />
      <img
        src={word}
        alt="Freckle"
        className={`w-auto ${big ? "h-6" : "h-4"}`}
        draggable={false}
      />
    </span>
  );
}
