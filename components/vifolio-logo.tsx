import Image from "next/image";

/** The Vifolio "V" mark (480×270, transparent). Size it with a height class, e.g. "h-8 w-auto". */
export function VifolioLogo({ className = "h-8 w-auto", alt = "Vifolio" }: { className?: string; alt?: string }) {
  return <Image src="/vifolio-logo.webp" alt={alt} width={480} height={270} className={className} />;
}
