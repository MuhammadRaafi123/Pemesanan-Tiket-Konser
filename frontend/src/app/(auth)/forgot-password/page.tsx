import { AuthShell } from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";

type ForgotPasswordPageProps = {
  searchParams: Promise<{
    token?: string | string[];
  }>;
};

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const { token } = await searchParams;
  const resetToken = Array.isArray(token) ? token[0] ?? null : token ?? null;
  const isResetFlow = token !== undefined;

  return (
    <AuthShell
      eyebrow={isResetFlow ? "Atur ulang password" : "Bantuan masuk"}
      title={isResetFlow ? "Buat password baru" : "Lupa password?"}
      description={
        isResetFlow
          ? "Buat password baru yang kuat agar kamu bisa kembali masuk dan melanjutkan rencana konsermu."
          : "Masukkan email yang terhubung ke akunmu. Kami akan mengirim tautan untuk membuat password baru."
      }
      invitationTitle={isResetFlow ? "Amankan kembali akun Tixora-mu." : "Akunmu selalu bisa kamu akses kembali."}
      invitationDescription={
        isResetFlow
          ? "Pilih password baru yang mudah kamu ingat dan sulit ditebak. Setelah tersimpan, kamu bisa langsung masuk dan menemukan konser berikutnya."
          : "Lupa password bisa terjadi. Minta tautan pemulihan melalui email, lalu atur password baru agar tiket dan rencana konsermu tetap mudah diakses."
      }
    >
      {isResetFlow ? (
        <ResetPasswordForm token={resetToken} />
      ) : (
        <ForgotPasswordForm />
      )}
    </AuthShell>
  );
}
