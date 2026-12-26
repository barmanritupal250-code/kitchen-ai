import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  History,
  Plus,
  Share2,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { IngredientCategory } from '../../types';
import { Badge, Button, EmptyState } from '../ui/Shared';

const CATEGORIES: IngredientCategory[] = ['Vegetables', 'Fruits', 'Dairy', 'Grains', 'Spices', 'Meat', 'Seafood', 'Bakery', 'Other'];

export function ShoppingListView() {
  const {
    shoppingLists,
    shoppingItems,
    shoppingHistory,
    activeListId,
    setActiveListId,
    createShoppingList,
    deleteShoppingList,
    addShoppingItem,
    toggleShoppingItem,
    removeShoppingItem,
    completeShoppingTrip,
    notify,
  } = useApp();

  const [newItemName, setNewItemName] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newUnit, setNewUnit] = useState('pcs');
  const [newCategory, setNewCategory] = useState<IngredientCategory>('Vegetables');
  const [newListName, setNewListName] = useState('');
  const [showNewList, setShowNewList] = useState(false);

  const items = useMemo(
    () => shoppingItems.filter((i) => i.listId === activeListId),
    [shoppingItems, activeListId],
  );
  const purchasedCount = items.filter((i) => i.isPurchased).length;
  const pct = items.length ? Math.round((purchasedCount / items.length) * 100) : 0;

  const grouped = useMemo(() => {
    const map = new Map<IngredientCategory, typeof items>();
    items.forEach((it) => {
      const list = map.get(it.category) || [];
      list.push(it);
      map.set(it.category, list);
    });
    return Array.from(map.entries());
  }, [items]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    addShoppingItem({
      listId: activeListId,
      name: newItemName.trim(),
      quantity: Math.max(0.1, Number(newQty) || 1),
      unit: newUnit,
      category: newCategory,
      isPurchased: false,
    });
    setNewItemName('');
    setNewQty('1');
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    createShoppingList(newListName);
    setNewListName('');
    setShowNewList(false);
  };

  const handleShare = async () => {
    const listTitle = shoppingLists.find((l) => l.id === activeListId)?.name || 'Shopping List';
    const text =
      `${listTitle}\n` +
      items.map((i) => `${i.isPurchased ? '[x]' : '[ ]'} ${i.name} — ${i.quantity} ${i.unit}`).join('\n');
    if (navigator.share) await navigator.share({ title: listTitle, text }).catch(() => {});
    else {
      await navigator.clipboard?.writeText(text);
      notify('Shopping list copied to clipboard!', 'success');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50 sm:text-3xl flex items-center gap-2">
            <ShoppingCart size={24} className="text-forest-600 dark:text-saffron-400" /> Smart Shopping List
          </h1>
          <p className="mt-1 text-sm text-forest-700/75 dark:text-cream-200/70">
            Organize groceries by category across multiple lists, archive trips, and share.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 size={14} /> Share
          </Button>
          {purchasedCount > 0 && (
            <Button variant="secondary" size="sm" onClick={completeShoppingTrip}>
              <CheckCircle2 size={14} /> Complete Trip
            </Button>
          )}
          <Button size="sm" onClick={() => setShowNewList((v) => !v)}>
            <Plus size={14} /> New List
          </Button>
        </div>
      </div>

      {/* Lists Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {shoppingLists.map((list) => (
          <div key={list.id} className="inline-flex items-center">
            <button
              onClick={() => setActiveListId(list.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeListId === list.id
                  ? 'bg-forest-700 text-cream-50'
                  : 'bg-white border border-cream-300 text-forest-800 dark:bg-forest-900 dark:border-forest-700 dark:text-cream-100'
              }`}
            >
              {list.name}
            </button>
            {shoppingLists.length > 1 && activeListId === list.id && (
              <button
                onClick={() => deleteShoppingList(list.id)}
                className="ml-1 text-rose-500 hover:text-rose-700"
                aria-label="Delete list"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>

      {showNewList && (
        <form onSubmit={handleCreateList} className="kitchen-card flex gap-2 p-3">
          <input
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="List name (e.g. Weekend Party)..."
            className="flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2 text-sm dark:border-forest-700 dark:bg-forest-900"
          />
          <Button type="submit" size="sm">Create</Button>
        </form>
      )}

      {/* Progress Bar */}
      <div className="kitchen-card p-4">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>{purchasedCount} of {items.length} purchased</span>
          <span className="text-forest-700 dark:text-saffron-400">{pct}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream-200 dark:bg-forest-800">
          <div className="h-full rounded-full bg-forest-600 transition-all duration-300 dark:bg-saffron-400" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Add Item Form */}
      <form onSubmit={handleAddItem} className="kitchen-card grid gap-2.5 p-4 sm:grid-cols-12">
        <input
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          placeholder="Add grocery item (e.g. Coriander)..."
          className="sm:col-span-5 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
        />
        <input
          type="number"
          step="0.1"
          min="0.1"
          value={newQty}
          onChange={(e) => setNewQty(e.target.value)}
          className="sm:col-span-2 rounded-xl border border-cream-300 bg-cream-50 px-3 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
        />
        <select
          value={newUnit}
          onChange={(e) => setNewUnit(e.target.value)}
          className="sm:col-span-2 rounded-xl border border-cream-300 bg-cream-50 px-2 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
        >
          {['pcs', 'g', 'kg', 'ml', 'L', 'bunch', 'pack'].map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as IngredientCategory)}
          className="sm:col-span-2 rounded-xl border border-cream-300 bg-cream-50 px-2 py-2.5 text-sm dark:border-forest-700 dark:bg-forest-900"
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Button type="submit" className="sm:col-span-1" aria-label="Add item">
          <Plus size={18} />
        </Button>
      </form>

      {/* Grouped Items */}
      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={24} />}
          title="Your list is empty"
          subtitle="Add groceries above or import missing ingredients straight from any recipe."
        />
      ) : (
        <div className="space-y-4">
          {grouped.map(([cat, list]) => (
            <div key={cat} className="kitchen-card p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-forest-600 dark:text-saffron-400">
                  {cat}
                </h3>
                <Badge tone="cream">{list.length}</Badge>
              </div>
              <ul className="divide-y divide-cream-200 dark:divide-forest-800/70">
                {list.map((it) => (
                  <li key={it.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      onClick={() => toggleShoppingItem(it.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          it.isPurchased
                            ? 'border-forest-700 bg-forest-700 text-cream-50'
                            : 'border-forest-300 dark:border-forest-600'
                        }`}
                      >
                        {it.isPurchased && <Check size={12} />}
                      </span>
                      <div className={it.isPurchased ? 'line-through opacity-55' : ''}>
                        <div className="text-sm font-medium">{it.name}</div>
                        {it.sourceRecipeTitle && (
                          <div className="text-[11px] text-forest-600/70 dark:text-forest-300/70">
                            For {it.sourceRecipeTitle}
                          </div>
                        )}
                      </div>
                    </button>
                    <span className="text-xs font-semibold text-forest-700 dark:text-saffron-400">
                      {it.quantity} {it.unit}
                    </span>
                    <button
                      onClick={() => removeShoppingItem(it.id)}
                      className="text-rose-500 hover:text-rose-700"
                      aria-label="Delete item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Shopping History */}
      {shoppingHistory.length > 0 && (
        <div className="kitchen-card p-5 space-y-3">
          <h2 className="font-display text-lg font-bold flex items-center gap-2">
            <History size={18} className="text-forest-600 dark:text-saffron-400" /> Shopping History
          </h2>
          <div className="space-y-2.5">
            {shoppingHistory.map((h) => (
              <div key={h.id} className="rounded-xl bg-cream-100 p-3 text-xs dark:bg-forest-900/60">
                <div className="flex items-center justify-between font-semibold">
                  <span>{h.listName}</span>
                  <span className="text-forest-600 dark:text-saffron-400">
                    {h.purchasedItems}/{h.totalItems} bought · {new Date(h.completedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1 opacity-75 line-clamp-2">{h.items.join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
