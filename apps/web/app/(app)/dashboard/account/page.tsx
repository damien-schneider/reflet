import { Suspense } from "react";
import { AccountPage } from "@/features/account/components/account-page";

export default function Account() {
  return (
    <Suspense>
      <AccountPage />
    </Suspense>
  );
}
