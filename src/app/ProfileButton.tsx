import { useContext } from "react";
import { IconButton } from "../ui/Button";
import { IconProfile } from "../ui/icons";
import { OpenProfileContext } from "./openProfile.ts";

/** Phones: the way to Profile, at the start of a screen's header. A wide screen has it in the side bar. */
export function ProfileButton() {
  const openProfile = useContext(OpenProfileContext);
  return <IconButton className="mobile-only" label="Profile" icon={<IconProfile />} variant="raised" onClick={openProfile} />;
}
