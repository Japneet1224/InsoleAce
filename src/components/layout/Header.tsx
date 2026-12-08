import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  Phone,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { BRAND_INFO, NAV_ITEMS } from '../../data';

const NAV_CONCEPT = [
  { label: 'The Experience', href: '#how-it-works' },
  { label: 'How It Works', href: '#makers' },
  { label: 'Materials', href: '#fit-route' },
];

// Slim 3-item nav for shop/product pages — feels like an app, not a website
const NAV_SHOP_SIMPLE = [
  { label: 'Shop', href: '/products/' },
  { label: 'About', href: '/about-us/' },
];

export function Header() {
  const { totalItems, isDrawerOpen, openDrawer, closeDrawer } = useCart();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownPinned, setDropdownPinned] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileConditionsOpen, setMobileConditionsOpen] = useState(false);

  const dropdownWrapperRef = useRef<HTMLDivElement | null>(null);
  const openedByHoverRef = useRef(false);

  // Close menus on route navigation
  useEffect(() => {
    setDropdownOpen(false);
    setDropdownPinned(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Ensure Mobile Navigation and CartDrawer never stay open simultaneously
  useEffect(() => {
    if (isDrawerOpen) {
      setMobileMenuOpen(false);
      setDropdownOpen(false);
      setDropdownPinned(false);
    }
  }, [isDrawerOpen]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        dropdownWrapperRef.current &&
        !dropdownWrapperRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
        setDropdownPinned(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setDropdownPinned(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Lock body scroll when mobile drawer is open, and auto-close on desktop expansion (>=1024px)
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 1024px)')
        : null;

    if (mq?.matches) {
      setMobileMenuOpen(false);
    }

    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileMenuOpen(false);
      }
    };

    mq?.addEventListener('change', handleViewportChange);

    return () => {
      mq?.removeEventListener('change', handleViewportChange);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const handleDropdownMouseEnter = () => {
    if (!dropdownOpen) {
      openedByHoverRef.current = true;
      setDropdownOpen(true);
    }
  };

  const handleDropdownMouseLeave = () => {
    if (!dropdownPinned) {
      openedByHoverRef.current = false;
      setDropdownOpen(false);
    }
  };

  const handleDropdownButtonClick = () => {
    if (openedByHoverRef.current && dropdownOpen && !dropdownPinned) {
      openedByHoverRef.current = false;
      setDropdownPinned(true);
      return;
    }
    const next = !dropdownOpen;
    openedByHoverRef.current = false;
    setDropdownOpen(next);
    setDropdownPinned(next);
  };

  const isHome = location.pathname === '/';
  // Any route that is part of the commerce flow (not the marketing homepage)
  const isShop = !isHome;

  return (
    <header className={`sticky top-0 z-40 w-full border-b transition-all duration-300 ${scrolled || !isHome ? 'border-white/10 glass-surface' : 'border-transparent bg-transparent backdrop-blur-sm'}`}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="group flex min-w-0 shrink-0 items-center gap-2 sm:gap-3 focus-visible:outline-2"
        >
          <img
            src={BRAND_INFO.logoFullUrl}
            alt={BRAND_INFO.logoAlt}
            className="h-8 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-9"
          />
          <div className="flex min-w-0 flex-col leading-none">
            <span className="font-display text-base font-semibold tracking-tight text-bone sm:text-lg">
              {BRAND_INFO.brandName}
            </span>
            <span className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.16em] text-teal sm:text-[10px] sm:tracking-[0.22em]">
              Orthotic Lab
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {/* Concept anchor links for homepage */}
          {isHome && NAV_CONCEPT.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-bone/85 transition hover:bg-white/5 hover:text-bone"
            >
              {item.label}
            </a>
          ))}
          {/* Shop pages: slim 3-item app-style nav */}
          {!isHome && (
            <>
              {NAV_SHOP_SIMPLE.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={({ isActive }) =>
                    `relative px-3.5 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-white after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-[#c8f231] after:content-[""]'
                        : 'text-bone/70 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {/* Conditions dropdown (Medical Feet Pain) */}
              {(() => {
                const condItem = NAV_ITEMS.find((i) => i.children && i.children.length > 0);
                if (!condItem) return null;
                return (
                  <div
                    ref={dropdownWrapperRef}
                    className="relative"
                    onMouseEnter={handleDropdownMouseEnter}
                    onMouseLeave={handleDropdownMouseLeave}
                  >
                    <button
                      type="button"
                      aria-expanded={dropdownOpen}
                      aria-haspopup="menu"
                      onClick={handleDropdownButtonClick}
                      className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium transition-colors ${
                        dropdownOpen ? 'text-white' : 'text-bone/70 hover:text-white'
                      }`}
                    >
                      <span>Conditions</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-200 ${
                          dropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {dropdownOpen && (
                      /* pt-2 bridges the gap so mouseleave never fires mid-travel */
                      <div className="absolute left-0 top-full z-50 w-72 pt-2">
                        <div
                          role="menu"
                          aria-label="Medical Conditions"
                          className="rounded-2xl border border-white/12 bg-[#15171E]/95 p-2 shadow-2xl backdrop-blur-xl"
                        >
                          <div className="mb-1 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-silver-muted">
                            Conditions
                          </div>
                          <ul className="space-y-0.5">
                            {condItem.children!.map((child) => (
                              <li key={child.href} role="none">
                                <NavLink
                                  to={child.href}
                                  role="menuitem"
                                  onClick={() => {
                                    setDropdownOpen(false);
                                    setDropdownPinned(false);
                                  }}
                                  className={({ isActive }) =>
                                    `block rounded-xl px-3 py-2 text-sm transition ${
                                      isActive
                                        ? 'bg-emerald/15 text-teal font-medium'
                                        : 'text-bone/85 hover:bg-white/8 hover:text-bone'
                                    }`
                                  }
                                >
                                  {child.label}
                                </NavLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </nav>

        {/* Utilities */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {/* Marketing homepage: show neon "Enter the Shop" CTA */}
          {isHome && (
            <Link
              to="/products/"
              className="hidden btn-accent px-4 py-2 text-xs uppercase tracking-[0.1em] lg:inline-flex"
            >
              Enter the Shop →
            </Link>
          )}

          {/* Shop pages: show cart button with live item count */}
          {isShop && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setDropdownOpen(false);
                setDropdownPinned(false);
                openDrawer();
              }}
              aria-label={`Shopping cart — ${totalItems} item${totalItems !== 1 ? 's' : ''}`}
              data-testid="header-cart-button"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#1C1F28] px-3 text-sm font-medium text-bone transition hover:border-[#c8f231]/60 hover:text-white sm:h-10 sm:gap-2 sm:px-4"
            >
              <ShoppingBag className="h-4 w-4 text-[#c8f231]" />
              <span className="hidden font-mono text-xs sm:inline">Cart</span>
              {totalItems > 0 && (
                <span
                  data-testid="cart-badge"
                  className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#c8f231] px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-black tabular-nums"
                >
                  {totalItems}
                </span>
              )}
            </button>
          )}

          <Link
            to="/my-account/"
            aria-label="My Account"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone/90 transition hover:border-teal/60 hover:text-teal sm:h-10 sm:w-10"
          >
            <User className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={() => {
              const next = !mobileMenuOpen;
              if (next && isDrawerOpen) {
                closeDrawer();
              }
              setMobileMenuOpen(next);
            }}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            data-testid="mobile-menu-button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/5 text-bone transition hover:border-teal/60 sm:h-10 sm:w-10 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          data-lenis-prevent
          className="fixed inset-x-0 top-18 bottom-0 z-50 overflow-y-auto border-t border-white/10 bg-[#0D0E12]/98 px-5 py-6 backdrop-blur-2xl lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="space-y-2">
            {/* Flat links */}
            {[{ label: 'Home', href: '/' }, { label: 'Shop', href: '/products/' }, { label: 'About', href: '/about-us/' }].map((item) => (
              <NavLink
                key={item.href}
                to={item.href}
                end={item.href === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block rounded-2xl border px-4 py-3.5 text-base font-medium transition ${
                    isActive
                      ? 'border-[#c8f231]/40 bg-[#c8f231]/8 text-white'
                      : 'border-white/10 bg-[#15171E] text-bone hover:border-white/25'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {/* Conditions dropdown */}
            {(() => {
              const condItem = NAV_ITEMS.find((i) => i.children && i.children.length > 0);
              if (!condItem) return null;
              return (
                <div className="rounded-2xl border border-white/10 bg-[#15171E]">
                  <button
                    type="button"
                    aria-expanded={mobileConditionsOpen}
                    onClick={() => setMobileConditionsOpen((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-base font-medium text-bone"
                  >
                    <span>Conditions</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#c8f231] transition-transform ${
                        mobileConditionsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {mobileConditionsOpen && (
                    <ul className="space-y-1 border-t border-white/10 px-3 py-2">
                      {condItem.children!.map((child) => (
                        <li key={child.href}>
                          <NavLink
                            to={child.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={({ isActive }) =>
                              `block rounded-xl px-3 py-2 text-sm ${
                                isActive
                                  ? 'bg-emerald/15 text-teal font-medium'
                                  : 'text-bone/80 hover:bg-white/5 hover:text-bone'
                              }`
                            }
                          >
                            {child.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}
          </nav>

          <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
            {isShop && (
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); openDrawer(); }}
                className="flex w-full items-center justify-between rounded-2xl border border-[#c8f231]/30 bg-[#c8f231]/8 px-4 py-3 text-sm font-medium text-white"
              >
                <span>Cart</span>
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#c8f231]" />
                  {totalItems > 0 && (
                    <span className="rounded-full bg-[#c8f231] px-2 py-0.5 font-mono text-[11px] font-bold text-black">
                      {totalItems}
                    </span>
                  )}
                </span>
              </button>
            )}
            <Link
              to="/my-account/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#15171E] px-4 py-3 text-sm font-medium text-bone"
            >
              <span>My Account</span>
              <User className="h-4 w-4 text-teal" />
            </Link>
            <a
              href={`tel:${BRAND_INFO.whatsappNumber}`}
              className="flex items-center justify-between rounded-2xl border border-emerald/30 bg-emerald/10 px-4 py-3 text-sm font-medium text-emerald"
            >
              <span>Consult Meerut Maker</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                <Phone className="h-3.5 w-3.5" />
                {BRAND_INFO.phoneDisplay}
              </span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
