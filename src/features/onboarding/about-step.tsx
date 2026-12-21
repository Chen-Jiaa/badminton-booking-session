import { useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isCustomAvatar } from "@/features/profile/avatar";
import { AvatarCropper } from "@/features/profile/avatar-cropper";
import { profileQueryOptions, updateNameFn, updatePhoneFn } from "@/features/profile/server";
import { useAvatarUpload } from "@/features/profile/use-avatar-upload";
import { StepFooter } from "./step";

/** What someone types after the fixed "+60": "12-345 6789", but also "012…" or a full number. */
function withCountryCode(value: string) {
  const typed = value.trim();
  if (!typed || typed.startsWith("+") || typed.startsWith("60")) return typed;
  return `+60${typed.replace(/^0/, "")}`;
}

export function AboutStep({ onNext }: { onNext: () => void }) {
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const photo = useAvatarUpload();
  const [name, setName] = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(profile?.phone?.replace(/^\+60/, "") ?? "");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (name.trim() !== profile?.name) {
        const result = await updateNameFn({ data: { name } });
        if (result.type !== "SUCCESS") {
          toast.error(result.type === "BUSINESS_ERROR" ? result.code : "Couldn't save your name");
          return;
        }
      }
      const fullPhone = withCountryCode(phone);
      if (fullPhone !== (profile?.phone ?? "")) {
        const result = await updatePhoneFn({ data: { phone: fullPhone } });
        if (result.type !== "SUCCESS") {
          toast.error(result.type === "BUSINESS_ERROR" ? result.code : "Couldn't save your number");
          return;
        }
      }
      await queryClient.invalidateQueries();
      onNext();
    } catch {
      toast.error("Couldn't save your details");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-1 flex-col">
      <div className="mt-7 flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={profile?.image || undefined} alt="" />
          <AvatarFallback className="bg-brand text-2xl font-semibold text-brand-foreground">
            {name.charAt(0).toUpperCase() || "U"}
          </AvatarFallback>
        </Avatar>
        <div className="text-sm">
          <p className="font-semibold">
            {isCustomAvatar(profile?.image ?? null)
              ? "Your photo"
              : profile?.image
                ? "Photo from Google"
                : "No photo yet"}
          </p>
          <button
            type="button"
            disabled={photo.uploading}
            onClick={() => fileInput.current?.click()}
            className="-my-2 min-h-11 font-medium text-brand-strong"
          >
            {photo.uploading ? "Uploading…" : "Change photo"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={photo.onPick}
          />
        </div>
      </div>

      <div className="mt-6">
        <Label htmlFor="welcome-name">Name</Label>
        <Input
          id="welcome-name"
          className="mt-1.5 h-12 text-base"
          autoComplete="name"
          maxLength={30}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="mt-4">
        <Label htmlFor="welcome-phone">
          WhatsApp number <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <div className="mt-1.5 flex gap-2">
          <span className="flex h-12 items-center rounded-lg border border-input bg-muted px-3.5">
            +60
          </span>
          <Input
            id="welcome-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="12-345 6789"
            className="h-12 text-base"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">
          Hosts use this to reach you on game day (if needed). Only hosts and admins can see it.
        </p>
      </div>

      <StepFooter>
        <Button type="submit" size="cta" className="h-13" disabled={saving || !name.trim()}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Continue"}
        </Button>
      </StepFooter>
      <AvatarCropper
        file={photo.picked}
        saving={photo.uploading}
        onCancel={photo.cancel}
        onSave={photo.upload}
      />
    </form>
  );
}
