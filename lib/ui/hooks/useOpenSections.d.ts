import { type SideMenuSection } from "../components/sideMenuModel.js";
type OpenSections = Readonly<Record<string, boolean>>;
/**
 * Which sections of the side menu are open. A section opens when its item becomes
 * the active one, because the place someone just went to must not stay hidden. With
 * `openSections` from outside, that is a request like any other.
 */
export declare const useOpenSections: ({ sections, activeId, openSections, onOpenSectionsChange, }: {
    sections: readonly SideMenuSection[];
    activeId: string | undefined;
    openSections: OpenSections | undefined;
    onOpenSectionsChange: ((next: Record<string, boolean>) => void) | undefined;
}) => {
    isOpen: (section: SideMenuSection) => boolean;
    toggle: (section: SideMenuSection) => void;
};
export {};
