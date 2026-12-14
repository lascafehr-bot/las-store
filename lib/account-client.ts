"use client";

import { useEffect, useState } from "react";

export type Account = { loading: boolean; enabled: boolean; signedIn: boolean; phone: string; balance: number };

const OFF: Account = { loading: false, enabled: false, signedIn: false, phone: "", balance: 0 };

/** Who is signed in and how many points they have, as the server says. Anything unexpected counts as switched off. */
export function useAccount(): Account {
  const [account, setAccount] = useState<Account>({ ...OFF, loading: true });
  useEffect(() => {
    fetch("/api/account/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAccount({ ...OFF, enabled: data?.enabled === true, signedIn: data?.signedIn === true, phone: String(data?.phone ?? ""), balance: Number(data?.balance) || 0 }))
      .catch(() => setAccount(OFF));
  }, []);
  return account;
}
