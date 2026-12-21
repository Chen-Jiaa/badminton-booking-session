import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { signOutFn } from "@/features/auth/server";

export function SignOutButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await signOutFn();
    queryClient.removeQueries({ queryKey: ["current-user"] });
    navigate({ to: "/login" });
  }

  return (
    <Button type="button" variant="outline" size="cta" onClick={handleSignOut}>
      Sign out
    </Button>
  );
}
