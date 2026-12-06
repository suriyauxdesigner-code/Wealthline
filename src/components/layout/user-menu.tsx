"use client";

import { CaretUpDownIcon, GearSixIcon, SignOutIcon, UserIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { displayName as resolveDisplayName, useAuthUser } from "@/hooks/use-auth-user";
import { createClient } from "@/lib/supabase/client";

export function UserMenu() {
  const router = useRouter();
  const authUser = useAuthUser();
  const displayName = resolveDisplayName(authUser);

  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="mt-1 flex w-full items-center gap-3 rounded-full px-2 py-2 text-sm hover:bg-muted">
          <Avatar className="size-8">
            <AvatarFallback className="bg-hero text-white text-xs font-semibold">{initials}</AvatarFallback>
          </Avatar>
          <span className="flex-1 truncate text-left font-medium">{displayName}</span>
          <CaretUpDownIcon className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-56">
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <UserIcon /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <GearSixIcon /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <SignOutIcon /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
