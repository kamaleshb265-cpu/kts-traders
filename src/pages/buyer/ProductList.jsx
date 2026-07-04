import { useEffect, useState } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState(searchParams.get('category') || '');
  const [sortBy, setSortBy] = useState('newest');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  useEffect(() => {
    async function load() {
      const [prodSnap, catSnap] = await Promise.all([
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'categories')),
      ]);
      setProducts(prodSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      setCategories(catSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }
    load();
  }, []);

  const catMap = categories.reduce((m, c) => { m[c.id] = c.name; return m; }, {});

  let filtered = products.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      p.name?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q);
    const matchCat = !filterCat || p.categoryName?.toLowerCase().includes(filterCat.toLowerCase()) || catMap[p.categoryId]?.toLowerCase().includes(filterCat.toLowerCase());
    const matchMin = !priceRange.min || p.price >= parseFloat(priceRange.min);
    const matchMax = !priceRange.max || p.price <= parseFloat(priceRange.max);
    return matchSearch && matchCat && matchMin && matchMax;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'discount') return (b.discount || 0) - (a.discount || 0);
    const da = a.createdAt?.toDate?.() || new Date(0);
    const db2 = b.createdAt?.toDate?.() || new Date(0);
    return db2 - da;
  });

  const parentCats = categories.filter(c => !c.parentId);

  if (loading) return <div className="page-loading">Loading products...</div>;

  return (
    <div className="page" style={{ padding: 0 }}>
      {/* Hero */}
      <div className="shop-hero">
        <h1>🏪 KTS Traders</h1>
        <p>Quality products at best prices</p>
        <div className="shop-search-bar">
          <span>🔍</span>
          <input
            placeholder="Search products, brands, categories..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="shop-layout" style={{ padding: '24px 16px' }}>
        {/* Filters Sidebar */}
        <aside className="shop-filters">
          <h3 className="filter-title">Filters</h3>

          <div className="filter-section">
            <h4 className="filter-label">Category</h4>
            <div className="filter-options">
              <label className="filter-option">
                <input type="radio" name="cat" checked={!filterCat} onChange={() => setFilterCat('')} />
                <span>All Categories</span>
              </label>
              {parentCats.map(c => (
                <label key={c.id} className="filter-option">
                  <input type="radio" name="cat" checked={filterCat === c.name} onChange={() => setFilterCat(c.name)} />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-section">
            <h4 className="filter-label">Price Range (₹)</h4>
            <div style={{ display: 'flex', gap: 8 }}>
              <input className="form-input" placeholder="Min" type="number" value={priceRange.min}
                onChange={e => setPriceRange(p => ({ ...p, min: e.target.value }))} />
              <input className="form-input" placeholder="Max" type="number" value={priceRange.max}
                onChange={e => setPriceRange(p => ({ ...p, max: e.target.value }))} />
            </div>
          </div>

          <button className="btn btn-secondary btn-full" onClick={() => { setSearch(''); setFilterCat(''); setPriceRange({ min: '', max: '' }); }}>
            Clear Filters
          </button>
        </aside>

        {/* Products Area */}
        <div style={{ flex: 1 }}>
          <div className="shop-toolbar">
            <p style={{ color: '#6b7280' }}><strong>{filtered.length}</strong> products found</p>
            <select className="form-input" style={{ width: 180 }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Best Rating</option>
              <option value="discount">Best Discount</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state">
              <span style={{ fontSize: 64 }}>🏪</span>
              <h3>{search || filterCat ? 'No products found' : 'No products yet'}</h3>
              <p>{search || filterCat
                ? 'Try different search terms or filters'
                : 'Sellers have not added any products yet. Check back soon!'
              }</p>
            </div>
          ) : (
            <div className="products-grid">
              {filtered.map(p => <ProductCard key={p.id} product={p} showSeller />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
