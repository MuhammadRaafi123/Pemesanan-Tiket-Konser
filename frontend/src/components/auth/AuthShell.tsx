import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  invitationTitle?: string;
  invitationDescription?: string;
}

export function AuthShell({ eyebrow, title, description, children, footer }: AuthShellProps) {
  return (
    <main className="min-h-[100dvh] bg-[#f7f4fa] px-5 pb-10 pt-5 text-[#071653] sm:px-8 sm:pt-8">
      <div className="mx-auto w-full max-w-[480px]">
        <header className="mb-7 flex items-center justify-between">
          <Link href="/" aria-label="Tixora beranda" className="text-lg font-black tracking-[0.2em] text-[#071653]">TIXORA</Link>
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-[#e8e5ef] bg-white px-3.5 py-2 text-xs font-semibold text-[#5c6482] transition hover:border-[#c8b7db] hover:text-[#071653]"><ArrowLeft className="h-3.5 w-3.5" />Kembali</Link>
        </header>

        <section className="rounded-[22px] border border-[#e8e5ef] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(7,22,83,0.24)] sm:p-7">
          <div className="mb-7">
            <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#6d28d9]">{eyebrow}</p>
            <h1 className="text-[29px] font-black leading-[1.18] tracking-tight text-[#071653] sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm leading-[22px] text-[#514b60]">{description}</p>
          </div>
          {children}
          {footer ? <div className="mt-6">{footer}</div> : null}
        </section>

        <p className="mt-6 text-center text-[0.65rem] text-[#8b90a7]">Tixora | Temukan momen musikmu.</p>
      </div>
    </main>
  );
}

export default AuthShell;
