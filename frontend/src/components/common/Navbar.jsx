import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const NEWS_UPDATES = [
  {
    badge: 'FREE SHIPPING',
    text: 'Complimentary express delivery on all orders above ₹500 across India.',
    ctaLabel: 'Browse Catalog',
    ctaTo: '/',
  },
  {
    badge: 'VISUAL AI',
    text: 'Upload any product photo in the hero bar to find instant catalog matches.',
    ctaLabel: 'Try It Now',
    ctaTo: '/',
  },
  {
    badge: 'NEW DROPS',
    text: 'Fresh seasonal arrivals added across Summer, Ethnic & Everyday Wear.',
    ctaLabel: 'Explore Picks',
    ctaTo: '/',
  },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { totalItems, subtotal } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 860 : false
  );
  const [newsIndex, setNewsIndex] = useState(0);
  const [newsPaused, setNewsPaused] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('novacart_ui_prefs');
      return saved
        ? JSON.parse(saved)
        : {
            shippingNudges: true,
            aiSuggestions: true,
            orderUpdates: true,
          };
    } catch {
      return { shippingNudges: true, aiSuggestions: true, orderUpdates: true };
    }
  });

  const dropdownRef = useRef(null);
  const navSearchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  // Track responsive breakpoint for phones & tablets
  useEffect(() => {
    function handleResize() {
      const mobile = window.innerWidth < 860;
      setIsMobile(mobile);
      if (!mobile) {
        setMobileOpen(false);
        setMobileSearchOpen(false);
      }
    }
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Detect scroll reliably even when html/body has overflow-x: hidden/clip
  useEffect(() => {
    function checkScrollPosition(e) {
      if (location.pathname !== '/') {
        setIsScrolled(true);
        return;
      }

      const mainEl = document.querySelector('main');
      if (mainEl) {
        const scrolledPastHero = mainEl.getBoundingClientRect().top < -140;
        setIsScrolled(scrolledPastHero);
        return;
      }

      const windowScroll =
        window.scrollY ||
        window.pageYOffset ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      const targetScroll =
        e?.target && typeof e.target.scrollTop === 'number' ? e.target.scrollTop : 0;

      setIsScrolled(Math.max(windowScroll, targetScroll) > 180);
    }

    checkScrollPosition();
    window.addEventListener('scroll', checkScrollPosition, { passive: true });
    document.addEventListener('scroll', checkScrollPosition, { passive: true, capture: true });
    window.addEventListener('resize', checkScrollPosition, { passive: true });

    return () => {
      window.removeEventListener('scroll', checkScrollPosition);
      document.removeEventListener('scroll', checkScrollPosition, { capture: true });
      window.removeEventListener('resize', checkScrollPosition);
    };
  }, [location.pathname]);

  // Keep navbar search synced with URL ?search= param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setNavSearch(params.get('search') || '');
  }, [location.search]);

  // Rotate store news ticker every 4.5s unless hovered
  useEffect(() => {
    if (newsPaused) return undefined;
    const timer = setInterval(() => {
      setNewsIndex((prev) => (prev + 1) % NEWS_UPDATES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [newsPaused]);

  // Close menus whenever route changes
  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  // Close dropdowns/modals on outside click or Escape; focus search on "/"
  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobileOpen(false);
        setMobileSearchOpen(false);
        setSettingsOpen(false);
      }
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && isScrolled && !isMobile) {
        e.preventDefault();
        navSearchInputRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isScrolled, isMobile]);

  function handleNavSearchSubmit(e) {
    e.preventDefault();
    const trimmed = navSearch.trim();
    window.dispatchEvent(new CustomEvent('novacart:catalog-search', { detail: { query: trimmed } }));
    navigate(trimmed ? `/?search=${encodeURIComponent(trimmed)}` : '/');
    if (isMobile) setMobileSearchOpen(false);
  }

  function handleClearNavSearch() {
    setNavSearch('');
    window.dispatchEvent(new CustomEvent('novacart:catalog-search', { detail: { query: '' } }));
    if (location.pathname === '/' && location.search) {
      navigate('/');
    }
  }

  function toggleMobileSearch() {
    setMobileOpen(false);
    setMobileSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => mobileSearchInputRef.current?.focus(), 60);
      }
      return next;
    });
  }

  function handleLogout() {
    setProfileOpen(false);
    setMobileOpen(false);
    logout();
    navigate('/');
  }

  function handleSavePrefs(e) {
    e.preventDefault();
    try {
      localStorage.setItem('novacart_ui_prefs', JSON.stringify(prefs));
    } catch {
      // Ignore storage quota restrictions
    }
    setPrefsSaved(true);
    setTimeout(() => {
      setPrefsSaved(false);
      setSettingsOpen(false);
    }, 850);
  }

  const currentNews = NEWS_UPDATES[newsIndex];
  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const pillLinkStyle = ({ isActive }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.42rem 0.85rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
    fontWeight: isActive ? 700 : 600,
    color: isActive ? 'var(--secondary-text)' : 'var(--text)',
    background: isActive ? 'var(--secondary)' : 'transparent',
    transition: 'all 0.16s ease',
    whiteSpace: 'nowrap',
  });

  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: isScrolled ? 'rgba(251, 249, 255, 0.96)' : 'rgba(251, 249, 255, 0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--border)',
          boxShadow: isScrolled ? '0 8px 26px rgba(40, 35, 61, 0.06)' : 'none',
          transition: 'box-shadow 0.22s ease, background 0.22s ease',
        }}
      >
        {/* Top News & Announcements Bar */}
        <div
          onMouseEnter={() => setNewsPaused(true)}
          onMouseLeave={() => setNewsPaused(false)}
          style={{
            background:
              'linear-gradient(90deg, var(--secondary) 0%, var(--tertiary) 50%, var(--accent) 100%)',
            borderBottom: '1px solid var(--border)',
            padding: isMobile ? '0.32rem 0.65rem' : '0.36rem 1rem',
            fontSize: isMobile ? '0.73rem' : '0.78rem',
            color: 'var(--text)',
          }}
        >
          <div
            style={{
              maxWidth: '1280px',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: isMobile ? '0.45rem' : '0.75rem',
            }}
          >
            <button
              type="button"
              onClick={() =>
                setNewsIndex((prev) => (prev - 1 + NEWS_UPDATES.length) % NEWS_UPDATES.length)
              }
              aria-label="Previous news update"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid var(--border)',
                borderRadius: '999px',
                width: '22px',
                height: '22px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text)',
                flexShrink: 0,
              }}
            >
              <ChevronLeft size={13} />
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                flexWrap: 'wrap',
                textAlign: 'center',
                flex: 1,
                minWidth: 0,
              }}
            >
              {!isMobile && (
                <span
                  style={{
                    background: 'var(--surface)',
                    color: 'var(--secondary-text)',
                    border: '1px solid var(--border)',
                    borderRadius: '999px',
                    padding: '0.1rem 0.55rem',
                    fontSize: '0.67rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                  }}
                >
                  {currentNews.badge}
                </span>
              )}
              <span style={{ fontWeight: 600 }}>{currentNews.text}</span>
              <Link
                to={currentNews.ctaTo}
                style={{
                  fontWeight: 700,
                  color: 'var(--secondary-text)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                  whiteSpace: 'nowrap',
                }}
              >
                {currentNews.ctaLabel} →
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setNewsIndex((prev) => (prev + 1) % NEWS_UPDATES.length)}
              aria-label="Next news update"
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid var(--border)',
                borderRadius: '999px',
                width: '22px',
                height: '22px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: 'var(--text)',
                flexShrink: 0,
              }}
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

        {/* Main Brand, Scroll-Reveal Search Bar, Navigation & Profile Bar */}
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: isMobile ? '0.6rem 0.85rem' : '0.72rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isMobile ? '0.55rem' : '0.9rem',
          }}
        >
          {/* Brand Logo */}
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: isMobile ? '0.55rem' : '0.7rem',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: isMobile ? '34px' : '38px',
                height: isMobile ? '34px' : '38px',
                borderRadius: isMobile ? '11px' : '12px',
                background: 'linear-gradient(135deg, var(--primary) 0%, #443B6E 100%)',
                color: '#EDE8FF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(40, 35, 61, 0.16)',
                flexShrink: 0,
              }}
            >
              <Sparkles size={isMobile ? 17 : 19} />
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <span
                  style={{
                    fontFamily: 'Manrope, Inter, sans-serif',
                    fontSize: isMobile ? '1.15rem' : '1.3rem',
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: 'var(--text)',
                  }}
                >
                  NovaCart
                </span>
                {!isMobile && (
                  <span
                    style={{
                      fontSize: '0.64rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      background: 'var(--tertiary)',
                      color: 'var(--tertiary-text)',
                      padding: '0.14rem 0.5rem',
                      borderRadius: '999px',
                    }}
                  >
                    Studio
                  </span>
                )}
              </div>
              {!isMobile && (
                <span style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 500 }}>
                  Curated AI Storefront
                </span>
              )}
            </div>
          </Link>

          {/* Desktop Center: Scroll-Activated Search Bar + Navigation Pill */}
          {!isMobile && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                flex: 1,
                minWidth: 0,
              }}
            >
              <form
                onSubmit={handleNavSearchSubmit}
                aria-hidden={!isScrolled}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: 'var(--surface)',
                  border: isScrolled ? '1px solid var(--border)' : '0px solid transparent',
                  borderRadius: '999px',
                  padding: isScrolled ? '0.32rem 0.42rem 0.32rem 0.85rem' : '0px',
                  boxShadow: isScrolled ? '0 3px 12px rgba(40, 35, 61, 0.05)' : 'none',
                  maxWidth: isScrolled ? '340px' : '0px',
                  width: isScrolled ? '100%' : '0px',
                  opacity: isScrolled ? 1 : 0,
                  transform: isScrolled ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.96)',
                  overflow: 'hidden',
                  pointerEvents: isScrolled ? 'auto' : 'none',
                  transition:
                    'max-width 0.28s cubic-bezier(0.22, 1, 0.36, 1), width 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, transform 0.24s ease',
                }}
              >
                <Search size={15} color="var(--secondary-text)" style={{ flexShrink: 0 }} />
                <input
                  ref={navSearchInputRef}
                  type="text"
                  tabIndex={isScrolled ? 0 : -1}
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Search catalog... (press /)"
                  aria-label="Search catalog"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    width: '100%',
                    fontSize: '0.84rem',
                    color: 'var(--text)',
                  }}
                />
                {navSearch && (
                  <button
                    type="button"
                    onClick={handleClearNavSearch}
                    aria-label="Clear search"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      padding: '0.15rem',
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
                <button
                  type="submit"
                  tabIndex={isScrolled ? 0 : -1}
                  style={{
                    background: 'var(--secondary)',
                    color: 'var(--secondary-text)',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '0.3rem 0.72rem',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  Go
                </button>
              </form>

              <nav
                aria-label="Primary Navigation"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: '999px',
                  padding: '0.26rem',
                  boxShadow: '0 2px 10px rgba(40, 35, 61, 0.04)',
                  flexShrink: 0,
                }}
              >
                <NavLink to="/" end style={pillLinkStyle}>
                  Catalog
                </NavLink>

                {user && (
                  <NavLink to="/orders" style={pillLinkStyle}>
                    <Package size={15} />
                    <span>My Orders</span>
                  </NavLink>
                )}

                {isAdmin && (
                  <NavLink to="/admin" style={pillLinkStyle}>
                    <ShieldCheck size={15} />
                    <span>Admin</span>
                  </NavLink>
                )}
              </nav>
            </div>
          )}

          {/* Right: Mobile Search Trigger + Cart Pill + Profile / Menu */}
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.45rem' : '0.65rem', flexShrink: 0 }}>
            {isMobile && (
              <button
                type="button"
                onClick={toggleMobileSearch}
                aria-label="Toggle catalog search"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  background: mobileSearchOpen ? 'var(--secondary)' : 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: mobileSearchOpen ? 'var(--secondary-text)' : 'var(--text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {mobileSearchOpen ? <X size={16} /> : <Search size={16} />}
              </button>
            )}

            <Link
              to="/cart"
              aria-label="Shopping Cart"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: isMobile ? '0.38rem' : '0.48rem',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '999px',
                padding: isMobile ? '0.4rem 0.72rem' : '0.46rem 0.9rem',
                color: 'var(--text)',
                fontWeight: 700,
                fontSize: isMobile ? '0.8rem' : '0.85rem',
                boxShadow: '0 2px 8px rgba(40, 35, 61, 0.04)',
              }}
            >
              <ShoppingBag size={isMobile ? 15 : 16} color="var(--secondary-text)" />
              {!isMobile && <span>Cart</span>}
              <span
                style={{
                  background: totalItems > 0 ? 'var(--primary)' : 'var(--secondary)',
                  color: totalItems > 0 ? '#FFFFFF' : 'var(--secondary-text)',
                  borderRadius: '999px',
                  padding: '0.08rem 0.48rem',
                  fontSize: '0.73rem',
                  fontWeight: 800,
                }}
              >
                {totalItems}
              </span>
              {!isMobile && subtotal > 0 && (
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--muted)',
                    fontWeight: 600,
                    borderLeft: '1px solid var(--border)',
                    paddingLeft: '0.48rem',
                  }}
                >
                  ₹{Number(subtotal).toLocaleString('en-IN')}
                </span>
              )}
            </Link>

            {!isMobile &&
              (user ? (
                <div ref={dropdownRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    aria-expanded={profileOpen}
                    aria-haspopup="menu"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.52rem',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '999px',
                      padding: '0.3rem 0.72rem 0.3rem 0.36rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 8px rgba(40, 35, 61, 0.05)',
                    }}
                  >
                    <span
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
                        color: 'var(--secondary-text)',
                        fontFamily: 'Manrope, Inter, sans-serif',
                        fontWeight: 800,
                        fontSize: '0.8rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {initials}
                    </span>
                    <span
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        color: 'var(--text)',
                        maxWidth: '105px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {user.name?.split(' ')[0] || 'Profile'}
                    </span>
                    <ChevronDown
                      size={15}
                      color="var(--muted)"
                      style={{
                        transform: profileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.16s ease',
                      }}
                    />
                  </button>

                  {profileOpen && (
                    <div
                      role="menu"
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: 'calc(100% + 0.55rem)',
                        width: '264px',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '18px',
                        boxShadow: '0 16px 38px rgba(40, 35, 61, 0.14)',
                        padding: '0.65rem',
                        zIndex: 60,
                      }}
                    >
                      <div
                        style={{
                          padding: '0.7rem 0.75rem',
                          borderRadius: '12px',
                          background: 'var(--bg)',
                          border: '1px solid var(--border)',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.4rem',
                          }}
                        >
                          <strong style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
                            {user.name}
                          </strong>
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '0.12rem 0.45rem',
                              borderRadius: '999px',
                              background: isAdmin ? 'var(--accent)' : 'var(--secondary)',
                              color: isAdmin ? 'var(--accent-text)' : 'var(--secondary-text)',
                            }}
                          >
                            {isAdmin ? 'Admin' : 'Member'}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--muted)',
                            marginTop: '0.18rem',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {user.email}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                        <Link
                          to="/orders"
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: 'var(--text)',
                          }}
                        >
                          <Package size={16} color="var(--secondary-text)" />
                          <span>Orders & Tracking</span>
                        </Link>

                        {isAdmin && (
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setProfileOpen(false)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.6rem',
                              padding: '0.55rem 0.75rem',
                              borderRadius: '10px',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              color: 'var(--text)',
                            }}
                          >
                            <ShieldCheck size={16} color="var(--tertiary-text)" />
                            <span>Admin Dashboard</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            setSettingsOpen(true);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: 'var(--text)',
                            background: 'transparent',
                            border: 'none',
                            width: '100%',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <Settings size={16} color="var(--secondary-text)" />
                          <span>Profile & Settings</span>
                        </button>

                        <div
                          style={{
                            height: '1px',
                            background: 'var(--border)',
                            margin: '0.35rem 0',
                          }}
                        />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: '10px',
                            fontSize: '0.85rem',
                            fontWeight: 700,
                            color: 'var(--danger)',
                            background: 'transparent',
                            border: 'none',
                            width: '100%',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <LogOut size={16} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Link to="/login" className="btn btn-secondary btn-sm">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-primary btn-sm">
                    Register
                  </Link>
                </div>
              ))}

            {isMobile && (
              <button
                type="button"
                onClick={() => {
                  setMobileSearchOpen(false);
                  setMobileOpen((prev) => !prev);
                }}
                aria-label="Toggle Menu"
                aria-expanded={mobileOpen}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  background: mobileOpen ? 'var(--secondary)' : 'var(--surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                {mobileOpen ? <X size={17} /> : <Menu size={17} />}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Expandable Search Bar (16px input prevents iOS Safari zoom) */}
        {isMobile && mobileSearchOpen && (
          <div
            style={{
              padding: '0.55rem 0.85rem 0.7rem',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
            }}
          >
            <form
              onSubmit={handleNavSearchSubmit}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: '999px',
                padding: '0.35rem 0.45rem 0.35rem 0.85rem',
              }}
            >
              <Search size={16} color="var(--secondary-text)" style={{ flexShrink: 0 }} />
              <input
                ref={mobileSearchInputRef}
                type="text"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search catalog..."
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  width: '100%',
                  fontSize: '16px',
                  color: 'var(--text)',
                }}
              />
              {navSearch && (
                <button
                  type="button"
                  onClick={handleClearNavSearch}
                  aria-label="Clear search"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    display: 'inline-flex',
                  }}
                >
                  <X size={16} />
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{ borderRadius: '999px', padding: '0.38rem 0.85rem' }}
              >
                Search
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {isMobile && mobileOpen && (
          <div
            style={{
              padding: '0.85rem',
              borderTop: '1px solid var(--border)',
              background: 'var(--surface)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              boxShadow: '0 16px 36px rgba(40, 35, 61, 0.14)',
            }}
          >
            {user && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '12px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  marginBottom: '0.2rem',
                }}
              >
                <span
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
                    color: 'var(--secondary-text)',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {initials}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>
                    {user.name}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user.email}
                  </div>
                </div>
              </div>
            )}

            <NavLink to="/" end style={pillLinkStyle} onClick={() => setMobileOpen(false)}>
              Catalog
            </NavLink>

            {user && (
              <NavLink to="/orders" style={pillLinkStyle} onClick={() => setMobileOpen(false)}>
                <Package size={15} />
                <span>My Orders</span>
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin" style={pillLinkStyle} onClick={() => setMobileOpen(false)}>
                <ShieldCheck size={15} />
                <span>Admin Dashboard</span>
              </NavLink>
            )}

            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setSettingsOpen(true);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '999px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: 'var(--text)',
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <Settings size={15} color="var(--secondary-text)" />
                  <span>Profile & Settings</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '999px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    color: 'var(--danger)',
                    background: 'transparent',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem' }}>
                <Link
                  to="/login"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Profile & Settings Modal */}
      {settingsOpen && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Profile and Settings"
          onClick={() => setSettingsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(40, 35, 61, 0.35)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              padding: isMobile ? '1.35rem' : '1.75rem',
              borderRadius: '22px',
              boxShadow: '0 20px 50px rgba(40, 35, 61, 0.2)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'var(--secondary)',
                    color: 'var(--secondary-text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <User size={18} />
                </span>
                <div>
                  <h2 style={{ fontSize: '1.15rem' }}>Profile & Settings</h2>
                  <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Account details & shopping preferences
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                style={{
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '10px',
                  width: '32px',
                  height: '32px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--text)',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: '14px',
                padding: '0.85rem 1rem',
                marginBottom: '1.15rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.8rem',
              }}
            >
              <span
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '999px',
                  background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
                  color: 'var(--secondary-text)',
                  fontFamily: 'Manrope, Inter, sans-serif',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {initials}
              </span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text)' }}>
                  {user.name}
                </div>
                <div
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {user.email}
                </div>
              </div>
            </div>

            <form onSubmit={handleSavePrefs}>
              <div
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--muted)',
                  marginBottom: '0.6rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <Bell size={13} />
                <span>Storefront & AI Preferences</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.6rem',
                  marginBottom: '1.25rem',
                }}
              >
                {[
                  {
                    key: 'shippingNudges',
                    title: 'Free-shipping threshold reminders',
                    desc: 'Show progress toward the ₹500 free-delivery unlock.',
                  },
                  {
                    key: 'aiSuggestions',
                    title: 'Personalized AI bundle picks',
                    desc: 'Tailor hero quick-prompts using your active cart items.',
                  },
                  {
                    key: 'orderUpdates',
                    title: 'Order dispatch status alerts',
                    desc: 'Highlight shipment updates on your Orders dashboard.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      padding: '0.65rem 0.8rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      cursor: 'pointer',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text)' }}>
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--muted)',
                          marginTop: '0.15rem',
                        }}
                      >
                        {item.desc}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[item.key])}
                      onChange={(e) =>
                        setPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      style={{
                        marginTop: '0.2rem',
                        accentColor: 'var(--primary)',
                        width: '16px',
                        height: '16px',
                      }}
                    />
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSettingsOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {prefsSaved ? <Check size={15} /> : null}
                  <span>{prefsSaved ? 'Saved!' : 'Save Preferences'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}