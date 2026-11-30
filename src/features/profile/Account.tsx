import { useEffect, useRef, useState } from "react";
import { displayName, useAuth } from "@/features/auth/auth";
import { useProfile } from "@/features/profile/profile";
import { supabase } from "@/lib/supabase";
import Modal, { Field, btnGhost, btnPrimary, btnSmall } from "@/components/shared/Modal";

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
      aria-label="Profile"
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
  const [name, setName] = useState("");
  const [nmsg, setNmsg] = useState<string | null>(null);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [pmsg, setPmsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [imsg, setImsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ibusy, setIbusy] = useState(false);

  useEffect(() => {
    if (!accountOpen) return;
    setName(displayName(session));
    setNmsg(null);
    setPmsg(null);
    setImsg(null);
    setCur("");
    setNext("");
  }, [accountOpen]);

  if (!accountOpen) return null;
  const current = displayName(session);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || !session) return;
    const a = await supabase.auth.updateUser({ data: { display_name: n } });
    if (a.error) return setNmsg(a.error.message);
    await supabase
      .from("profiles")
      .update({ display_name: n })
      .eq("id", session.user.id);
    setNmsg("Saved.");
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8)
      return setPmsg({
        ok: false,
        text: "New password must be at least 8 characters.",
      });
    setBusy(true);
    const err = await changePassword(cur, next);
    setBusy(false);
    setPmsg({ ok: !err, text: err ?? "Password changed." });
    if (!err) {
      setCur("");
      setNext("");
    }
  };

  return (
    <Modal title="Profile" onClose={() => setAccountOpen(false)}>
      <div className="mb-6 flex items-center gap-4">
        <Avatar url={avatar} name={current} className="size-20 text-2xl" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm text-smoke">
            {session?.user.email}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              disabled={ibusy}
              onClick={() => pick.current?.click()}
              className={btnSmall}
            >
              {ibusy ? "Uploading…" : "Change picture"}
            </button>
            {avatar && (
              <button
                onClick={async () => setImsg(await clearAvatar())}
                className={btnSmall}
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
            setIbusy(true);
            setImsg(await setAvatar(f));
            setIbusy(false);
          }}
        />
      </div>
      {imsg && <p className="-mt-3 mb-4 text-sm text-ash">{imsg}</p>}

      <form onSubmit={saveName} className="flex flex-col gap-3">
        <Field
          label="Name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
        />
        {nmsg && <p className="text-sm text-ash">{nmsg}</p>}
        <button
          disabled={!name.trim() || name.trim() === current}
          className={btnPrimary}
        >
          Save name
        </button>
      </form>

      <div className="my-6 border-t border-slate" />

      <form onSubmit={savePassword} className="flex flex-col gap-3">
        <div className="font-display text-sm font-semibold">
          Change password
        </div>
        <Field
          label="Current password"
          type="password"
          value={cur}
          onChange={(e) => setCur(e.target.value)}
        />
        <Field
          label="New password"
          type="password"
          placeholder="At least 8 characters"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        {pmsg && (
          <p className={`text-sm ${pmsg.ok ? "text-bone" : "text-ash"}`}>
            {pmsg.text}
          </p>
        )}
        <button disabled={busy || !cur || !next} className={btnPrimary}>
          {busy ? "Please wait…" : "Update password"}
        </button>
      </form>

      <button onClick={signOut} className={`${btnGhost} mt-6 w-full`}>
        Sign out
      </button>
    </Modal>
  );
}
