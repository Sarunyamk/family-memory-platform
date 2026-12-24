"use client";

import { Button } from "@/components/ui/button";
import { useSignOut } from "../hooks/use-sign-out";

export function SignOutButton() {
  const { pending, error, signOut } = useSignOut();

  return (
    <div className="flex flex-col gap-2">
      {error ? (
        <p role="alert" className="text-meta font-medium text-danger">
          {error}
        </p>
      ) : null}
      <Button type="button" variant="secondary" disabled={pending} onClick={signOut}>
        {pending ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
      </Button>
    </div>
  );
}
