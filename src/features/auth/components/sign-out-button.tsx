"use client";

import { AtteeMascot } from "@/components/mascot/attee-mascot";
import { Button } from "@/components/ui/button";
import { useSignOut } from "../hooks/use-sign-out";

export function SignOutButton() {
  const { pending, goodbye, error, signOut } = useSignOut();
  const phase = goodbye ? "goodbye" : pending ? "pending" : "idle";

  return (
    <div className="flex w-full flex-col gap-2" data-signout-phase={phase}>
      {error ? (
        <p role="alert" className="our-notice-reveal text-meta font-medium text-danger">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <AtteeMascot
          size="sm"
          state={goodbye ? "goodbye" : "idle"}
          className="h-20 w-auto shrink-0"
          label={goodbye ? "อาตี๋โบกมือลาระหว่างออกจากระบบ" : undefined}
        />
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={signOut}
          className="min-w-40 flex-1"
        >
          {pending ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
        </Button>
      </div>
    </div>
  );
}
