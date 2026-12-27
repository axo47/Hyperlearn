import { useMutation } from "@tanstack/react-query";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { type Account, signOut } from "../api/auth";
import { codeOf } from "../api/client";
import { useSetAccount } from "../features/auth/useAccount";
import { useText } from "../text/useText";
import "./AccountMenu.css";
import { ErrorMessage } from "./ErrorMessage";
import { Menu } from "./Menu";

export function AccountMenu({ account }: { account: Account }) {
  const text = useText();
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const setAccount = useSetAccount();
  const leaving = useMutation({ mutationFn: signOut, onSuccess: () => setAccount(null) });

  function leave() {
    if (!leaving.isPending) leaving.mutate();
  }

  function openSettings() {
    // For its "Back". From the settings themselves, it still leads to the page before.
    const from = pathname === "/settings" ? state?.from : pathname + search;
    navigate("/settings", { state: { from } });
  }

  const [letter = ""] = account.name;

  return (
    <Menu
      label={`${text.sidebar.accountMenu}, ${account.name}`}
      className="AccountMenu"
      side="above"
      header={<p className="AccountMenu-email">{account.email}</p>}
      items={[
        { label: text.sidebar.settings, icon: Settings, onSelect: openSettings },
        { label: text.sidebar.signOut, icon: LogOut, onSelect: leave, keepOpen: true },
      ]}
      footer={leaving.error && <ErrorMessage code={codeOf(leaving.error)} />}
    >
      <span className="AccountMenu-letter">{letter.toUpperCase()}</span>
      <span className="AccountMenu-name">{account.name}</span>
      <ChevronsUpDown size={18} />
    </Menu>
  );
}
