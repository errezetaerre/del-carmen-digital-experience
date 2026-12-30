"use client";

import { useTranslations } from "next-intl";
import LanguageSwitcher from "@/i18n/LanguageSwitcher";

import Link from "@/i18n/navigation";
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { brand } from "@/config/brand";
import {
  NAVIGATION_ITEMS,
} from "../constants";

import { ParticleField } from "@/shared/ui/particle-field";
import useDialogFocus from "@/shared/hooks/useDialogFocus";

import { usePathname, useRouter } from "@/i18n/navigation";

import { isNavigationItemActive } from "../utils/isNavigationItemActive";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileMenu({
  isOpen,
  onClose,
}: MobileMenuProps) {
  const t = useTranslations("Navigation");
  const router = useRouter();
  const pathname = usePathname();

  const currentNavigationHref =
    NAVIGATION_ITEMS.find((item) =>
      isNavigationItemActive(
        pathname,
        item.href,
      ),
    )?.href ?? null;



  const currentItemRef =
    useRef<HTMLAnchorElement | null>(null);

  const [activeItem, setActiveItem] =
    useState<string | null>(null);

  const [previousOpen, setPreviousOpen] = useState(isOpen);
  if (previousOpen !== isOpen) {
    setPreviousOpen(isOpen);
    if (!isOpen) setActiveItem(null);
  }

  const activeItemRef =
    useRef<HTMLAnchorElement | null>(null);

  const navigationRef =
    useRef<HTMLElement | null>(null);

  const touchTrackingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(dialogRef, isOpen, { initialFocusRef: closeButtonRef, onEscape: onClose });

  const pointerRef = useRef({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      activeItemRef.current = null;

      pointerRef.current.active = false;

      touchTrackingRef.current = false;
    }
  }, [isOpen]);

  const getNavigationItemAtPoint = (
    x: number,
    y: number,
  ) => {
    const element =
      document.elementFromPoint(x, y);

    if (!element) {
      return null;
    }

    return element.closest(
      "[data-navigation-item]",
    ) as HTMLAnchorElement | null;
  };

  const updateTouchTarget = (
    x: number,
    y: number,
  ) => {
    pointerRef.current.x = x;
    pointerRef.current.y = y;

    const item =
      getNavigationItemAtPoint(x, y);

    if (!item) {
      activeItemRef.current =
        currentItemRef.current;

      setActiveItem(null);

      return null;
    }

    const href =
      item.dataset.navigationItem ?? null;

    activeItemRef.current = item;
    setActiveItem(href);

    return href;
  };

  const handlePointerDown = (
    event: React.PointerEvent<HTMLElement>,
  ) => {
    if (
      event.pointerType !== "touch" &&
      event.pointerType !== "pen"
    ) {
      return;
    }

    touchTrackingRef.current = true;

    pointerRef.current = {
      x: event.clientX,
      y: event.clientY,
      active: true,
    };

    navigationRef.current?.setPointerCapture(
      event.pointerId,
    );

    updateTouchTarget(
      event.clientX,
      event.clientY,
    );
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLElement>,
  ) => {
    if (!touchTrackingRef.current) {
      return;
    }

    updateTouchTarget(
      event.clientX,
      event.clientY,
    );
  };

  const handlePointerUp = (
    event: React.PointerEvent<HTMLElement>,
  ) => {
    if (!touchTrackingRef.current) {
      return;
    }

    const href = updateTouchTarget(
      event.clientX,
      event.clientY,
    );

    touchTrackingRef.current = false;
    pointerRef.current.active = false;

    try {
      navigationRef.current?.releasePointerCapture(
        event.pointerId,
      );
    } catch {
      // Pointer may already have been released.
    }

    if (!href) {
      setActiveItem(null);
      activeItemRef.current = null;

      return;
    }

    onClose();
    router.push(href);
  };

  const handlePointerCancel = () => {
    touchTrackingRef.current = false;
    pointerRef.current.active = false;

    setActiveItem(null);

    activeItemRef.current =
      currentItemRef.current;
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      ref={dialogRef}
      id="mobile-navigation"
      className="
        fixed
        inset-0
        z-[60]
        overflow-y-auto
        bg-[#080808]
        text-white/80
      "
      role="dialog"
      aria-modal="true"
      aria-label={t("mobile")}
    >
      {/* Particle atmosphere */}
      <ParticleField
        targetRef={activeItemRef}
        active={Boolean(activeItem || currentNavigationHref)}
        pointerRef={pointerRef}
        particleCount={65}
      />

      <div className="relative z-10 flex min-h-full flex-1 flex-col">
        {/* Header */}
        <div className="flex h-[72px] shrink-0 items-center justify-between px-6 [@media(max-height:380px)]:h-14">
          <Link
            href="/"
            onClick={onClose}
            className="
              font-sans
              text-sm
              font-light
              uppercase
              tracking-[0.30em]
              text-white
            "
          >
            <span>{brand.name}</span>

            <span
              className="
                block
                text-[10px]
                tracking-[0.28em]
                text-brand-gold
              "
            >
              by {brand.parentBrand}
            </span>
          </Link>

          {/* Close */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t("closeMenu")}
            className="
              flex
              h-11
              w-11
              items-center
              justify-center
              font-sans
              text-[32px]
              font-light
              leading-none
              text-white/55
              transition-all
              duration-300
              hover:text-brand-gold
              focus-visible:text-brand-gold
              focus-visible:outline-none
            "
          >
            ×
          </button>
        </div>

        {/* Navigation */}
        <nav
          ref={navigationRef}
          className="
            flex
            flex-1
            touch-none
            items-center
            px-8

            [@media(orientation:landscape)_and_(max-height:600px)]:py-4
          "
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <ul
            className="
              w-full
              grid gap-y-7
              [@media(max-height:680px)]:gap-y-2
              [@media(orientation:landscape)_and_(max-height:530px)]:grid-cols-2
            "
          >
            {NAVIGATION_ITEMS.map((item) => {
              const isCurrentRoute =
                isNavigationItemActive(
                  pathname,
                  item.href,
                );


              const isActive =
                activeItem === item.href;

              const isHighlighted =
                isActive || isCurrentRoute;

              // isActive
              //   ? "bg-black text-brand-gold"
              //   : isCurrentRoute
              //     ? "bg-transparent text-brand-gold"
              //     : "bg-transparent text-white/85",

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={
                      isCurrentRoute ? "page" : undefined
                    }
                    onClick={(event) => {
                      /*
                       * Touch navigation is confirmed
                       * manually on pointer release.
                       */
                      if (
                        touchTrackingRef.current
                      ) {
                        event.preventDefault();
                        return;
                      }

                      onClose();
                    }}
                    ref={(element) => {
                      if (!element) return;

                      if (isCurrentRoute) {
                        currentItemRef.current = element;
                      }

                      if (isActive || (!activeItem && isCurrentRoute)) {
                        activeItemRef.current = element;
                      }
                    }}
                    onPointerEnter={(event) => {
                      if (
                        event.pointerType ===
                        "touch"
                      ) {
                        return;
                      }

                      activeItemRef.current =
                        event.currentTarget;

                      setActiveItem(item.href);
                    }}
                    onPointerLeave={(event) => {
                      if (
                        event.pointerType ===
                        "touch"
                      ) {
                        return;
                      }

                      setActiveItem(null);
                    }}
                    onFocus={(event) => {
                      activeItemRef.current =
                        event.currentTarget;

                      setActiveItem(item.href);
                    }}
                    onBlur={() => {
                      setActiveItem(null);
                    }}
                    data-navigation-item={
                      item.href
                    }
                    className={[
                      `
                        relative
                        z-10
                        block
                        w-fit
                        rounded-sm
                        px-4
                        py-2
                        font-display
                        text-3xl
                        font-light
                        tracking-[0.01em]
                        transition-all
                        duration-500

                        [@media(max-height:560px)]:py-1
                        [@media(max-height:560px)]:text-2xl
                      `,
                      isHighlighted
                        ? "bg-black text-brand-gold"
                        : "bg-transparent text-white/85",
                    ].join(" ")}

                  >
                    {t(item.key)}

                  </Link>
                </li>
              );
            })}
            <li className="px-4 py-2 [@media(max-height:560px)]:py-1">
              <button type="button" disabled data-gallery-cart="menu"
                className="flex cursor-default flex-wrap items-baseline gap-x-3 gap-y-1 text-left text-white/65">
                <span className="font-display text-3xl font-light tracking-[0.01em] [@media(max-height:560px)]:text-2xl">{t("bag")}</span>
                <span className="font-sans text-[10px] uppercase tracking-[0.13em]">{t("comingSoon")}</span>
              </button>
            </li>
          </ul>
        </nav>

        {/* Footer */}
        <div
          className="
            shrink-0
            px-8
            pb-10

            [@media(orientation:landscape)_and_(max-height:600px)]:pb-5
          "
        >
          <LanguageSwitcher
            onNavigate={onClose}
            className="
              font-sans
              text-xs
              uppercase
              tracking-[0.18em]
              text-brand-gold
              transition-opacity
              duration-300
              hover:opacity-60
            "
          />
        </div>
      </div>
    </div>
  );
}
