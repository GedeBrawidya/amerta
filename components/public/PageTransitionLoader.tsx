"use client";

import gsap from "gsap";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

function isCatalogFlowPath(path: string): boolean {
  const clean = path.split("?")[0]?.split("#")[0] ?? "";
  return clean === "/catalog" || clean.startsWith("/catalog/") || clean === "/demo" || clean.startsWith("/demo/");
}

export function PageTransitionLoader({
  logoUrl,
  brandName = "Elve",
}: {
  logoUrl?: string | null;
  brandName?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  const [visible, setVisible] = useState(() => !isCatalogFlowPath(pathname));

  const curtainRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const skippedRef = useRef(false);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const skipCurtain = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;

    timelineRef.current?.kill();
    const curtain = curtainRef.current;
    const logo = logoRef.current;
    if (!curtain) {
      setVisible(false);
      return;
    }

    if (logo) {
      gsap.to(logo, {
        y: -12,
        opacity: 0,
        duration: 0.18,
        ease: "power2.in",
      });
    }

    gsap.to(curtain, {
      yPercent: -100,
      duration: 0.65,
      ease: "expo.inOut",
      onComplete: () => setVisible(false),
    });
  }, []);

  const playSequence = useCallback((onCovered?: () => void) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      onCovered?.();
      setVisible(false);
      return;
    }

    skippedRef.current = false;
    setVisible(true);

    window.requestAnimationFrame(() => {
      const curtain = curtainRef.current;
      const logo = logoRef.current;
      if (!curtain || !logo) return;

      timelineRef.current?.kill();
      gsap.set(curtain, { yPercent: 0 });
      gsap.set(logo, { y: 8, opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
        },
      });

      // 1. Muncul pelan (0.4s)
      tl.to(logo, {
        y: 0,
        opacity: 1,
        duration: 0.4,
        ease: "power3.out",
      });

      // 2. Diam sebentar (0.35s) + optional callback while covered
      tl.add(() => {
        onCovered?.();
      }, "+=0.18");
      tl.to({}, { duration: 0.17 });

      // 3. Menghilang ke atas (0.28s)
      tl.to(logo, {
        y: -12,
        opacity: 0,
        duration: 0.28,
        ease: "power2.in",
      });

      // 4. Tirai biru terangkat dengan efek pelan -> ngebut -> ngerem halus (0.9s)
      tl.to(curtain, {
        yPercent: -100,
        duration: 0.9,
        ease: "expo.inOut",
      });

      timelineRef.current = tl;
    });
  }, []);

  // Run once on initial page load / refresh (skip on catalog / demo flow)
  useEffect(() => {
    if (isCatalogFlowPath(pathnameRef.current)) {
      setVisible(false);
      return;
    }
    const id = window.setTimeout(() => {
      playSequence();
    }, 0);
    return () => {
      window.clearTimeout(id);
      timelineRef.current?.kill();
    };
  }, [playSequence]);

  // Allow Footer "Kembali ke Atas", footer nav & menu clicks to replay the blue curtain
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      let resolved: URL;
      try {
        resolved = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (resolved.origin !== window.location.origin) return;
      if (resolved.pathname === window.location.pathname) return;

      // Skip green curtain completely for catalog / demo navigation
      if (
        isCatalogFlowPath(window.location.pathname) ||
        isCatalogFlowPath(resolved.pathname)
      ) {
        return;
      }

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReduced) return;

      e.preventDefault();
      const targetHref = `${resolved.pathname}${resolved.search}${resolved.hash}`;
      playSequence(() => {
        router.push(targetHref);
        if (!resolved.hash) {
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
      });
    };

    const handleBackToHome = () => {
      playSequence(() => {
        if (pathnameRef.current !== "/") {
          router.push("/");
        }
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      });
    };

    const handleRouteTransition = (e: Event) => {
      const customEvent = e as CustomEvent<{ href?: string }>;
      const href = customEvent.detail?.href;
      if (!href) return;

      if (
        isCatalogFlowPath(pathnameRef.current) ||
        isCatalogFlowPath(href)
      ) {
        router.push(href);
        if (!href.includes("#")) {
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
        return;
      }

      playSequence(() => {
        router.push(href);
        if (!href.includes("#")) {
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
      });
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("amerta:back-to-home", handleBackToHome);
    window.addEventListener("amerta:route-transition", handleRouteTransition);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("amerta:back-to-home", handleBackToHome);
      window.removeEventListener(
        "amerta:route-transition",
        handleRouteTransition
      );
    };
  }, [playSequence, router]);

  // Allow instant skip via click or Enter / Space key
  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        skipCurtain();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, skipCurtain]);

  if (!visible || isCatalogFlowPath(pathname)) {
    return null;
  }

  return (
    <div
      ref={curtainRef}
      onClick={skipCurtain}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-deep"
    >
      <div
        ref={logoRef}
        className="relative flex h-12 w-40 items-center justify-center opacity-0 sm:h-14 sm:w-44"
      >
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={brandName}
            fill
            priority
            unoptimized
            sizes="176px"
            className="object-contain"
          />
        ) : (
          <span className="font-serif text-3xl font-medium tracking-wide text-white">
            {brandName}
          </span>
        )}
      </div>
    </div>
  );
}
