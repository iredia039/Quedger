import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth.tsx';
import { ThemeToggle } from '../ui/ThemeToggle.tsx';
import { Modal } from '../ui/Modal.tsx';
import { api } from '../../lib/api.js';
import type { OrderRow, TransactionRow } from '../../lib/api.js';
import type { Product } from '@quedger/shared';

interface TopbarProps {
  onMenuClick: () => void;
  sidebarOpen: boolean;
}

export function Topbar({ onMenuClick, sidebarOpen }: TopbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [productResults, setProductResults] = useState<Product[]>([]);
  const [orderResults, setOrderResults] = useState<OrderRow[]>([]);
  const [transactionResults, setTransactionResults] = useState<TransactionRow[]>([]);
  const [productSearchLoading, setProductSearchLoading] = useState(false);
  const [productSearchError, setProductSearchError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const productSearchRequestRef = useRef(0);

  const searchRecords = useCallback(async (query: string) => {
    const requestId = ++productSearchRequestRef.current;
    setProductSearchLoading(true);
    setProductSearchError(false);
    try {
      const [products, orders, transactions] = await Promise.all([
        api.products.list({ search: query, page: 1, pageSize: 5, status: 'all' }),
        api.orders.list({ search: query, page: 1, pageSize: 5 }),
        api.transactions.list({ search: query, page: 1, pageSize: 5 }),
      ]);
      if (requestId === productSearchRequestRef.current) {
        setProductResults(products.ok ? products.data.items : []);
        setOrderResults(orders.ok ? orders.data.items : []);
        setTransactionResults(transactions.ok ? transactions.data.items : []);
        setProductSearchError(!products.ok || !orders.ok || !transactions.ok);
      }
    } catch {
      if (requestId === productSearchRequestRef.current) {
        setProductResults([]);
        setOrderResults([]);
        setTransactionResults([]);
        setProductSearchError(true);
      }
    } finally {
      if (requestId === productSearchRequestRef.current) setProductSearchLoading(false);
    }
  }, []);

  const openSearch = useCallback(() => {
    productSearchRequestRef.current += 1;
    setProductSearchLoading(false);
    setProductResults([]);
    setOrderResults([]);
    setTransactionResults([]);
    setProductSearchError(false);
    setSearchQuery('');
    setSearchOpen(true);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('store:open-search', openSearch);
    window.addEventListener('keydown', onShortcut);
    return () => {
      window.removeEventListener('store:open-search', openSearch);
      window.removeEventListener('keydown', onShortcut);
    };
  }, [openSearch]);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  const initials = user?.email ? user.email.substring(0, 2).toUpperCase() : '??';

  return (
    <>
    <header className="app-topbar sticky top-0 z-10 flex h-topbar shrink-0 items-center gap-3 border-b border-border bg-white px-4 lg:px-6 dark:bg-slate-900 dark:border-slate-800">
      <button
        type="button"
        className="btn-ghost -ml-1 p-2 lg:hidden"
        onClick={onMenuClick}
        aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={sidebarOpen}
        aria-controls="sidebar"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <button type="button" className="btn-secondary h-ctrl-md px-3 text-sm" onClick={openSearch} aria-label="Search Quedger pages, tools, and products">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 shrink-0"><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="m16 16 4 4" /></svg>
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden lg:inline text-xs text-slate-400 font-sans ml-1">Ctrl K</kbd>
        </button>
        <ThemeToggle />

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg p-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-surface-raised dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label="User menu"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 dark:bg-brand-900/60 text-xs font-semibold text-brand-700 dark:text-brand-300">
              {initials}
            </span>
            <span className="hidden sm:inline max-w-[160px] truncate">{user?.storeName ?? user?.email}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 text-slate-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-border dark:border-slate-800 bg-white dark:bg-slate-900 py-1 shadow-card-hover" role="menu">
              <div className="border-b border-border dark:border-slate-800 px-4 py-2.5">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{user?.email}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user?.storeName ?? 'No store'}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-surface-raised dark:hover:bg-slate-800 rounded-b-lg"
                role="menuitem"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
    <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        query={searchQuery}
        setQuery={setSearchQuery}
        products={productResults}
        orders={orderResults}
        transactions={transactionResults}
        productsLoading={productSearchLoading}
        productsError={productSearchError}
        onSearchProducts={searchRecords}
      />
    </>
  );
}

const destinations = [
  { label: 'Dashboard', description: 'Sales overview and inventory alerts', path: '/dashboard', terms: 'home overview metrics revenue' },
  { label: 'Products', description: 'Catalogue, stock and product settings', path: '/products', terms: 'catalogue inventory items stock' },
  { label: 'Orders', description: 'Customer orders and fulfillment status', path: '/orders', terms: 'customer purchase fulfillment' },
  { label: 'Transactions', description: 'Verified payment history', path: '/transactions', terms: 'payments paystack history' },
  { label: 'QR Checkout', description: 'Store link and checkout instructions', path: '/checkout', terms: 'qr storefront link customer' },
  { label: 'AI Assistant', description: 'Ask about verified sales and inventory', path: '/assistant', terms: 'analytics ask questions ai' },
  { label: 'Store Settings', description: 'Store profile and preferences', path: '/settings', terms: 'configuration profile name' },
];

function SearchDialog({
  open, onClose, query, setQuery, products, orders, transactions, productsLoading, productsError, onSearchProducts,
}: {
  open: boolean;
  onClose: () => void;
  query: string;
  setQuery: (value: string) => void;
  products: Product[];
  orders: OrderRow[];
  transactions: TransactionRow[];
  productsLoading: boolean;
  productsError: boolean;
  onSearchProducts: (query: string) => Promise<void>;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQuery(''); window.setTimeout(() => inputRef.current?.focus(), 0); } }, [open, setQuery]);
  const normalized = query.trim().toLowerCase();
  const results = destinations.filter((item) => `${item.label} ${item.description} ${item.terms}`.toLowerCase().includes(normalized));
  useEffect(() => {
    if (!open || query.trim().length < 2) return;
    const timer = window.setTimeout(() => {
      void onSearchProducts(query.trim());
    }, 220);
    return () => { window.clearTimeout(timer); };
  }, [open, query, onSearchProducts]);

  return (
    <Modal open={open} onClose={onClose} title="Search Quedger" size="md">
      <label htmlFor="store-global-search" className="sr-only">Search pages, tools, and products</label>
      <input ref={inputRef} id="store-global-search" className="input" placeholder="Try “inventory” or “payments”…" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Search pages, products, orders, and transactions. Type at least two characters to search records. Press Ctrl K or ⌘ K to open.</p>
      <div className="mt-4 max-h-72 space-y-1 overflow-y-auto" role="group" aria-label="Search results">
        {results.map((item) => (
          <button key={item.path} type="button" className="w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised dark:hover:bg-slate-700 dark:focus-visible:bg-slate-700" onClick={() => { onClose(); navigate(item.path); }}>
            <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">{item.label}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{item.description}</span>
          </button>
        ))}
        {results.length === 0 && <p className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">No matching Quedger sections. Try another search.</p>}
        {normalized.length >= 2 && (
          <section className="mt-3 border-t border-border pt-3 dark:border-slate-700" aria-label="Matching records">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Matching records</p>
            {productsLoading && <p className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400" role="status">Searching Store…</p>}
            {!productsLoading && productsError && <p className="px-3 py-2 text-sm text-red-700 dark:text-red-300" role="status">Couldn’t search all Store records. Try again in a moment.</p>}
            {!productsLoading && products.map((product) => (
              <button key={product.id} type="button" className="w-full rounded-lg px-3 py-2 text-left hover:bg-surface-raised dark:hover:bg-slate-700" onClick={() => { onClose(); navigate(`/products?search=${encodeURIComponent(product.name)}`); }}>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">{product.name}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Product · {product.status}</span>
              </button>
            ))}
            {!productsLoading && orders.map((order) => (
              <button key={`order-${order.id}`} type="button" className="w-full rounded-lg px-3 py-2 text-left hover:bg-surface-raised dark:hover:bg-slate-700" onClick={() => { onClose(); navigate(`/orders?search=${encodeURIComponent(order.reference)}`); }}>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">Order {order.reference}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{order.customer_name ?? order.customer_email ?? 'Customer'} · {order.status}</span>
              </button>
            ))}
            {!productsLoading && transactions.map((transaction) => (
              <button key={`transaction-${transaction.id}`} type="button" className="w-full rounded-lg px-3 py-2 text-left hover:bg-surface-raised dark:hover:bg-slate-700" onClick={() => { onClose(); navigate(`/transactions?search=${encodeURIComponent(transaction.order_reference)}`); }}>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">Payment {transaction.order_reference}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Transaction · {transaction.status}</span>
              </button>
            ))}
            {!productsLoading && !productsError && products.length === 0 && orders.length === 0 && transactions.length === 0 && <p className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">No matching products, orders, or transactions.</p>}
          </section>
        )}
      </div>
    </Modal>
  );
}
