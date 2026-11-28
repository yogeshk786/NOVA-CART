import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingCart, Store, ShieldCheck, LogOut, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <Store size={21} color="#d4af37" />
          <span>NovaCart</span>
        </Link>

        <Link to="/" className="brand-crest" aria-label="NovaCart Home">
          NC
        </Link>

        <nav className="nav-links">
          <NavLink to="/" className="nav-link">
            Catalog
          </NavLink>

          <NavLink to="/cart" className="nav-link">
            <ShoppingCart size={17} />
            <span>Cart</span>
            {totalItems > 0 && <span className="badge-count">{totalItems}</span>}
          </NavLink>

          {user && (
            <NavLink to="/orders" className="nav-link">
              <Package size={17} />
              <span>My Orders</span>
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className="nav-link">
              <ShieldCheck size={17} />
              <span>Admin</span>
            </NavLink>
          )}

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>Hi, {user.name}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={14} />
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-link" style={{ color: 'var(--primary)' }}>
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
