"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ChevronLeftIcon } from "@/components/icons";

export function BackButton() {
  const router = useRouter();

  async function handleBack() {
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      router.push("/dashboard");
      return;
    }
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className="btn btn-subtle !py-2 !text-xs"
    >
      <ChevronLeftIcon className="size-4" />
      Kembali
    </button>
  );
}
