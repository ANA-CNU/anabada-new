import { TableHead } from "@/components/ui/table";
import { ProfileAvatar } from "../ProfileAvatar";

export function ActivityUserHead() {
  return <TableHead scope="col" className="ps-10 text-white/70">유저</TableHead>;
}

export function ActivityUser({ handle, name }: { readonly handle: string; readonly name: string }) {
  return <div className="flex min-w-0 items-center gap-2">
    <ProfileAvatar handle={handle} size={24} />
    <span className="truncate font-medium text-white">{name}</span>
  </div>;
}
