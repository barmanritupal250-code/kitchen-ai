import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Edit3,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { IngredientCategory, KitchenItem } from '../../types';
import { COMMON_STAPLES } from '../../data/recipes';
import { dateOffsetIso, daysUntil } from '../../lib/storage';
import { Badge, Button, EmptyState, Modal } from '../ui/Shared';

const CATEGORIES: Array<'All' | IngredientCategory> = [
  'All',
  'Vegetables',
  'Fruits',
  'Dairy',
  'Grains',
  'Spices',
  'Meat',
  'Seafood',
  'Bakery',
  'Other',
];

const UNITS = ['pcs', 'g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cups', 'cloves', 'bunch'];

export function KitchenView() {
  const {
    t,
    kitchenItems,
    addKitchenItem,
    updateKitchenItem,
    removeKitchenItem,
    expiringItems,
    navigate,
    setPendingScanIngredients,
  } = useApp();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | IngredientCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KitchenItem | null>(null);

  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<IngredientCategory>('Vegetables');
  const [formQty, setFormQty] = useState('1');
  const [formUnit, setFormUnit] = useState('pcs');
  const [formPurchase, setFormPurchase] = useState(dateOffsetIso(0));
  const [formExpiry, setFormExpiry] = useState(dateOffsetIso(7));

  const openAdd = () => {
    setEditing(null);
    setFormName('');
    setFormCategory('Vegetables');
    setFormQty('1');
    setFormUnit('pcs');
    setFormPurchase(dateOffsetIso(0));
    setFormExpiry(dateOffsetIso(7));
    setModalOpen(true);
  };

  const openEdit = (item: KitchenItem) => {
    setEditing(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormQty(String(item.quantity));
    setFormUnit(item.unit);
    setFormPurchase(item.purchaseDate);
    setFormExpiry(item.expiryDate);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const payload = {
      name: formName.trim(),
      category: formCategory,
      quantity: Math.max(0, Number(formQty) || 1),
      unit: formUnit,
      purchaseDate: formPurchase,
      expiryDate: formExpiry,
      source: editing?.source || ('manual' as const),
    };
    if (editing) updateKitchenItem(editing.id, payload);
    else addKitchenItem(payload);
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    return kitchenItems
      .filter((it) => (category === 'All' ? true : it.category === category))
      .filter((it) => it.name.toLowerCase().includes(search.trim().toLowerCase()))
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }, [kitchenItems, category, search]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl">
            {t.kitchen.title}
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            {t.kitchen.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setPendingScanIngredients(kitchenItems.slice(0, 6).map((i) => i.name));
              navigate('generator');
            }}
          >
            <Sparkles size={16} /> Cook with Pantry
          </Button>
          <Button onClick={openAdd}>
            <Plus size={16} /> {t.kitchen.addItem}
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="kitchen-card p-4">
          <div className="text-xs font-medium text-forest-600 dark:text-forest-300">Total Items</div>
          <div className="mt-1 font-display text-2xl font-bold">{kitchenItems.length}</div>
        </div>
        <div className="kitchen-card p-4">
          <div className="text-xs font-medium text-amber-700 dark:text-amber-300">Expiring ≤ 3d</div>
          <div className="mt-1 font-display text-2xl font-bold text-amber-700 dark:text-amber-300">
            {expiringItems.length}
          </div>
        </div>
        <div className="kitchen-card p-4">
          <div className="text-xs font-medium text-forest-600 dark:text-forest-300">Categories</div>
          <div className="mt-1 font-display text-2xl font-bold">
            {new Set(kitchenItems.map((i) => i.category)).size}
          </div>
        </div>
      </div>

      {/* Search + Category Pills */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your kitchen inventory..."
            className="w-full rounded-xl border border-cream-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-800 dark:bg-forest-900/70 dark:text-cream-100"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-forest-700 text-cream-50 shadow-sm'
                  : 'bg-white text-forest-800 border border-cream-200 hover:bg-cream-50 dark:bg-forest-900 dark:border-forest-800 dark:text-cream-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Package size={24} />}
          title={t.kitchen.emptyTitle}
          subtitle={t.kitchen.emptySubtitle}
          action={<Button onClick={openAdd}><Plus size={16} /> {t.kitchen.addItem}</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const d = daysUntil(item.expiryDate);
            const tone = d < 0 ? 'red' : d <= 3 ? 'amber' : 'green';
            const statusText =
              d < 0 ? t.kitchen.expired : d === 0 ? 'Today' : d === 1 ? '1 day left' : `${d} ${t.kitchen.expiringInDays}`;
            return (
              <div key={item.id} className="kitchen-card flex flex-col justify-between p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-forest-500 dark:text-saffron-400">
                      {item.category}
                    </span>
                    <h3 className="font-display text-lg font-bold text-forest-950 dark:text-cream-50">
                      {item.name}
                    </h3>
                    <div className="mt-0.5 text-sm font-medium text-forest-700 dark:text-cream-200">
                      {item.quantity} {item.unit}
                    </div>
                  </div>
                  <Badge tone={tone}>
                    {d <= 3 && <AlertTriangle size={11} />}
                    {statusText}
                  </Badge>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-cream-200 pt-3 text-[11px] text-forest-600/80 dark:border-forest-800 dark:text-forest-300">
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} /> Exp: {item.expiryDate || '—'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-1.5 hover:bg-cream-200 dark:hover:bg-forest-800"
                      aria-label="Edit ingredient"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => removeKitchenItem(item.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      aria-label="Remove ingredient"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Add Common Staples */}
      <div className="kitchen-card p-5">
        <h3 className="mb-3 font-display text-base font-bold text-forest-950 dark:text-cream-50">
          Quick Add Common Staples
        </h3>
        <div className="flex flex-wrap gap-2">
          {COMMON_STAPLES.map((s) => (
            <button
              key={s.name}
              onClick={() =>
                addKitchenItem({
                  name: s.name,
                  category: s.category,
                  quantity: s.unit === 'g' ? 250 : 2,
                  unit: s.unit,
                  purchaseDate: dateOffsetIso(0),
                  expiryDate: dateOffsetIso(s.shelfDays),
                  source: 'manual',
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-cream-300 bg-cream-50 px-3 py-1.5 text-xs font-semibold text-forest-800 transition hover:bg-forest-700 hover:text-cream-50 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
            >
              <Plus size={12} /> {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Ingredient' : t.kitchen.addItem}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold">Ingredient Name</label>
            <input
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Coriander, Paneer, Potatoes"
              className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-1">
              <label className="text-xs font-semibold">Quantity</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={formQty}
                onChange={(e) => setFormQty(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Unit</label>
              <select
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-2 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              >
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold">Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as IngredientCategory)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-2 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold">Purchase Date</label>
              <input
                type="date"
                value={formPurchase}
                onChange={(e) => setFormPurchase(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              />
            </div>
            <div>
              <label className="text-xs font-semibold">Expiry Date</label>
              <input
                type="date"
                value={formExpiry}
                onChange={(e) => setFormExpiry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit">{t.common.save}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
