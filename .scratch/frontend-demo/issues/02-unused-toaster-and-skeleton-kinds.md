# Toaster is mounted but nothing toasts
Status: ready-for-agent
Tag: hygiene

`main.tsx` mounts `Toaster`, and `useToast` has no caller outside `components/Toaster.tsx`. `LoadingSkeleton` declares kinds that no page uses. Workspace shows errors in a `role="alert"` banner instead.

Fix: delete `Toaster` and the unused skeleton kinds, or route the banner through `useToast`. Pick one. ADR 0004 asks for static skeletons, so keep the used kind.

## Comments
