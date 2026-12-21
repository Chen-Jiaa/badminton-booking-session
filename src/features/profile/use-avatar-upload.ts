import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  checkAvatarSource,
  cropAvatar,
  ensureAvatarReadable,
  type CropArea,
} from "@/features/profile/avatar";

/** Pick a photo, crop it, upload it. Pair with `<AvatarCropper>`. */
export function useAvatarUpload() {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same photo again still fires
    if (!file) return;
    try {
      checkAvatarSource(file);
      await ensureAvatarReadable(file);
      setPicked(file);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't read that photo");
    }
  }

  async function upload(area: CropArea) {
    if (!picked) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", await cropAvatar(picked, area));
      const res = await fetch("/api/avatar", { method: "POST", body });
      if (!res.ok) throw new Error((await res.text()) || "Couldn't upload photo");
      // The photo shows on the leaderboard, matches and rosters, so refresh everything
      await queryClient.invalidateQueries();
      setPicked(null);
      toast.success("Photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't upload photo");
    } finally {
      setUploading(false);
    }
  }

  return { picked, uploading, setUploading, onPick, upload, cancel: () => setPicked(null) };
}
