import { createContext } from "react";

/** How a screen's header gets to the Profile screen, on phones, where it has no place in the bottom bar. */
export const OpenProfileContext = createContext<() => void>(() => undefined);
