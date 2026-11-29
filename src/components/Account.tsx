import { useRef, useState } from "react";
import { displayName, useAuth } from "../auth";
import { useProfile } from "../profile";

export function Avatar({
  url,
  name,
  className = "size-9",
}: {
  url: string | null;
  name: string;
  className?: string;
}) {
  return url ? (
    <img
      src={url}
      alt=""
      className={`${className} shrink-0 rounded-full object-cover`}
    />
  ) : (
    <div
      className={`${className} grid shrink-0 place-items-center rounded-full bg-bone font-bold text-ink`}
    >
      {name[0]?.toUpperCase()}
    </div>
  );
}

export function AvatarButton() {
  const { session, setAccountOpen } = useAuth();
  const avatar = useProfile((s) => s.avatar);
  return (
    <button
      onClick={() => setAccountOpen(true)}
      aria-label="Account"
      className="rounded-full"
    >
      <Avatar url={avatar} name={displayName(session)} />
    </button>
  );
}

export default function Account() {
  const { session, accountOpen, setAccountOpen, changePassword, signOut } =
    useAuth();
  const { avatar, setAvatar, clearAvatar } = useProfile();
  const pick = useRef<HTMLInputElement>(null);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pbusy, setPbusy] = useState(false);
  const [pmsg, setPmsg] = useState<string | null>(null);

  if (!accountOpen) return null;
  const close = () => {
    setAccountOpen(false);
    setCur("");
    setNext("");
    setMsg(null);
    setPmsg(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) {
      setOk(false);
      return setMsg("New password must be at least 8 characters.");
    }
    setBusy(true);
    const err = await changePassword(cur, next);
    setBusy(false);
    setOk(!err);
    setMsg(err ?? "Password changed.");
    if (!err) {
      setCur("");
      setNext("");
    }
  };

  const cls =
    "w-full rounded-xl border border-slate bg-ink px-3 py-2.5 outline-none focus:border-ash";
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/70"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="max-h-[90dvh] w-[min(380px,92vw)] overflow-y-auto rounded-3xl bg-graphite p-6">
        <div className="mb-5 flex items-center gap-4">
          <Avatar
            url={avatar}
            name={displayName(session)}
            className="size-16 text-xl"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-lg font-semibold tracking-tight">
              {displayName(session)}
            </div>
            <div className="truncate text-sm text-smoke">
              {session?.user.email}
            </div>
            <div className="mt-1 flex gap-3 text-xs">
              <button
                disabled={pbusy}
                onClick={() => pick.current?.click()}
                className="text-ash hover:text-bone disabled:opacity-50"
              >
                {pbusy ? "Uploading…" : "Change picture"}
              </button>
              {avatar && (
                <button
                  onClick={async () => setPmsg(await clearAvatar())}
                  className="text-smoke hover:text-bone"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          <input
            ref={pick}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              setPbusy(true);
              setPmsg(await setAvatar(f));
              setPbusy(false);
            }}
          />
        </div>
        {pmsg && <p className="mb-3 text-sm text-ash">{pmsg}</p>}
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="text-sm font-medium">Change password</div>
          <input
            className={cls}
            type="password"
            placeholder="Current password"
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          />
          <input
            className={cls}
            type="password"
            placeholder="New password (8+ characters)"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          {msg && (
            <p className={`text-sm ${ok ? "text-bone" : "text-ash"}`}>{msg}</p>
          )}
          <button
            disabled={busy}
            className="rounded-full bg-bone py-2.5 font-bold text-ink disabled:opacity-50"
          >
            {busy ? "Please wait…" : "Update password"}
          </button>
        </form>
        <div className="mt-5 flex gap-2">
          <button
            onClick={signOut}
            className="flex-1 rounded-full border border-slate py-2.5 text-ash hover:text-bone"
          >
            Sign out
          </button>
          <button
            onClick={close}
            className="flex-1 rounded-full border border-slate py-2.5 text-ash hover:text-bone"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
