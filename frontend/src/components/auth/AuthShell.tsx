import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Music2, TicketCheck } from "lucide-react";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  invitationTitle?: string;
  invitationDescription?: string;
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
  invitationTitle = "Nikmati konser favoritmu.",
  invitationDescription = "Temukan pengalaman live yang berkesan dan simpan semua tiketmu dalam satu tempat.",
}: AuthShellProps) {
  return (
    <main className="min-h-[100dvh] bg-white text-[#071653] lg:grid lg:grid-cols-[1.2fr_0.8fr]">
      <section className="relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-[#071653] px-6 py-7 text-white sm:px-10 sm:py-9 lg:min-h-[100dvh] lg:px-14 lg:py-12 xl:px-20">
        <div aria-hidden className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 20% 15%, #6264b5 0, transparent 38%), radial-gradient(circle at 90% 85%, #c8b7db 0, transparent 34%)" }} />
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" aria-label="Tixora"><Image src="/tixora1.png" alt="Tixora" width={180} height={90} className="h-12 w-auto object-contain" priority /></Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold text-white/85 transition hover:border-white/50 hover:text-white lg:hidden"><ArrowLeft className="h-3.5 w-3.5" />Kembali</Link>
        </div>
        <div className="relative z-10 max-w-xl py-8 lg:py-0">
          <h2 className="max-w-lg text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">{invitationTitle}</h2>
          <p className="mt-5 max-w-md text-sm leading-7 text-white/70 sm:text-base">{invitationDescription}</p>
          <div className="mt-9 flex items-center gap-3 text-sm font-medium text-white/80"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><TicketCheck className="h-5 w-5 text-[#c8b7db]" /></span>Tiket digital, praktis dan aman</div>
        </div>
        <p className="relative z-10 hidden text-xs text-white/45 lg:block">© 2025 Tixora · Curated live experiences</p>
      </section>

      <section className="flex min-h-[calc(100dvh-280px)] items-center justify-center bg-white px-5 py-10 sm:px-10 lg:min-h-[100dvh] lg:px-12 xl:px-20">
        <div className="w-full max-w-[480px]">
          <div className="mb-7 flex justify-end"><Link href="/" className="hidden items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-[#5c6482] transition hover:bg-[#eeebf4] hover:text-[#071653] lg:inline-flex"><ArrowLeft className="h-3.5 w-3.5" />Kembali</Link></div>
          <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#6264b5]">{eyebrow}</p><h1 className="text-3xl font-extrabold tracking-tight text-[#071653] sm:text-4xl">{title}</h1><p className="mt-3 text-sm leading-6 text-[#5c6482]">{description}</p></div>
          <div>{children}</div>
          {footer ? <div className="mt-6">{footer}</div> : null}
          <p className="mt-7 text-center text-[0.65rem] text-[#8b90a7] lg:hidden">© 2025 Tixora · Curated live experiences</p>
        </div>
      </section>
    </main>
  );
}

export default AuthShell;
