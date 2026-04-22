import Link from "next/link";
import Image from "next/image";

type LogoProps = {
  className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <Link href="/">
      <Image
        src="/logo.png"
        alt="Bo Bun Bear"
        width={350}
        height={350}
        className={className}
        loading="eager"
        fetchPriority="high"
      />
    </Link>
  );
}
