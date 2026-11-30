import { supabase } from "@/lib/supabase";
import { useAuth } from "@/features/auth/auth";

function shrink(file: File, max = 640): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const size = Math.min(max, side);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d")!.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      c.toBlob(
        (b) =>
          b ? resolve(b) : reject(new Error("Could not process the image")),
        "image/jpeg",
        0.85,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file is not a readable image"));
    };
    img.src = url;
  });
}

export async function uploadImage(file: File, kind: string): Promise<string> {
  const user = useAuth.getState().session?.user.id;
  if (!user) throw new Error("Not signed in");
  const blob = await shrink(file);
  const path = `${user}/${kind}-${Date.now()}.jpg`;
  const up = await supabase.storage
    .from("images")
    .upload(path, blob, { contentType: "image/jpeg" });
  if (up.error) throw new Error(up.error.message);
  return supabase.storage.from("images").getPublicUrl(path).data.publicUrl;
}

export async function removeImage(url: string | null | undefined) {
  if (!url) return;
  const i = url.indexOf("/images/");
  if (i < 0) return;
  const path = decodeURIComponent(url.slice(i + 8).split("?")[0]);
  await supabase.storage.from("images").remove([path]);
}
