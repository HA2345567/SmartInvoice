-- Existing pending invitations must be reissued. No legacy invitation gains a capability.
ALTER TABLE "workspace_invitations" ADD COLUMN "tokenhash" TEXT;
