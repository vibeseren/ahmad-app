import Image from "next/image";
import logo from "@/assets/logo.webp";

/**
 * Rundes Logo. Steht meist direkt neben dem Namen und ist dann nur Schmuck
 * (alt=""); sonst `alt` angeben.
 */
export function Logo({
  size,
  alt = "",
  preload = false,
  className = "",
}: {
  size: number;
  alt?: string;
  /** Für das größte Bild oben auf der Seite: früher laden. */
  preload?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={logo}
      alt={alt}
      width={size}
      height={size}
      preload={preload}
      className={`shrink-0 rounded-full ${className}`}
    />
  );
}
