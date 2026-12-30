import type { Artwork } from "@/domains/artworks";
import { isArtworkAvailable } from "../../presentation/getArtworkPresentation";

export interface BookCommerceSlot {
    artwork: Artwork;
    element: HTMLElement;
}

interface InfoFace {
    workIndex: number;
    content: HTMLElement;
}

// The glass engine replaces the markup of each face. Give each nearby work a
// stable React portal and move its host with the work, including on a reversal.
export function createBookCommerce(
    works: readonly Artwork[],
    publish: ((slots: BookCommerceSlot[]) => void) | undefined,
    owner: Pick<Document, "createElement">,
) {
    const hosts = new Map<number, BookCommerceSlot>();

    // Called at a change of spread, never from the animation loop.
    return function place(center: number, fixed: InfoFace, moving?: InfoFace) {
        if (!publish) return;
        let changed = false;
        for (const [index, slot] of hosts) {
            if (Math.abs(center - index) <= 1) continue;
            slot.element.remove();
            hosts.delete(index);
            changed = true;
        }

        // Prepare only adjacent works. At rest, only the current one is in
        // the DOM. Its neighbours are ready before either edge can be grabbed.
        for (let i = Math.max(0, center - 1); i <= Math.min(works.length - 1, center + 1); i++) {
            const artwork = works[i];
            if (!isArtworkAvailable(artwork)) continue;
            let slot = hosts.get(i);
            if (!slot) {
                slot = {artwork, element: owner.createElement("span")};
                hosts.set(i, slot);
                changed = true;
            }
            const face = fixed.workIndex === i ? fixed : moving?.workIndex === i ? moving : null;
            const target = face?.content.querySelector<HTMLElement>("[data-book-commerce]") ?? null;
            const {element} = slot;
            // Wait for the turn to settle before allowing an inquiry.
            element.inert = Boolean(moving);
            if (element.parentElement === target) continue;
            if (target) target.appendChild(element);
            else element.remove();
        }
        if (changed) publish([...hosts.values()]);
    };
}
