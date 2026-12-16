import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { WalletDataProvider } from "@/lib/wallet-store";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const name =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    "";

  return (
    <WalletDataProvider
      userId={user.id}
      userName={name}
      userEmail={user.email ?? ""}
    >
      <AppShell name={name} email={user.email ?? ""}>
        {children}
      </AppShell>
    </WalletDataProvider>
  );
}
