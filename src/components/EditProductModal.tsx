import React, { useState, useEffect } from 'react';
import { Game, GamePackage } from '../types';
import { 
  X, 
  Plus, 
  Trash2, 
  Save, 
  Edit, 
  Sparkles, 
  Layers, 
  Image as ImageIcon, 
  Sliders, 
  CheckCircle2, 
  Tag, 
  CreditCard,
  UserCheck,
  Camera
} from 'lucide-react';

interface EditProductModalProps {
  game: Game | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (gameId: string, updatedData: Partial<Game>) => Promise<void>;
}

const DEFAULT_CATEGORIES = [
  'Top Up',
  'Login Top Up',
  'Subscription',
  'Game Pass',
  'Gift Cards',
  'Birthday Gift Card'
];

export const EditProductModal: React.FC<EditProductModalProps> = ({
  game,
  isOpen,
  onClose,
  onSave
}) => {
  if (!isOpen || !game) return null;

  // Tabs within the modal
  const [activeTab, setActiveTab] = useState<'info' | 'media' | 'packages' | 'credentials'>('info');

  // Form states
  const [name, setName] = useState(game.name || game.title || '');
  const [category, setCategory] = useState(game.category || 'Top Up');
  const [customCategory, setCustomCategory] = useState('');
  const [image, setImage] = useState(game.image || '');
  const [bannerUrl, setBannerUrl] = useState(game.bannerUrl || '');
  const [badge, setBadge] = useState(game.badge || '');
  const [currencyName, setCurrencyName] = useState(game.currencyName || 'Diamonds');
  const [deliverySpeed, setDeliverySpeed] = useState(game.deliverySpeed || 'Instant (1-5 Mins)');
  const [description, setDescription] = useState(game.description || '');

  // Credentials / Target ID settings
  const [idTypeLabel, setIdTypeLabel] = useState(game.idTypeLabel || 'Player ID (UID)');
  const [idPlaceholder, setIdPlaceholder] = useState(game.idPlaceholder || 'Enter your in-game User ID');
  const [hasServerZone, setHasServerZone] = useState<boolean>(!!game.hasServerZone);
  const [zoneLabel, setZoneLabel] = useState(game.zoneLabel || 'Server / Zone ID');
  const [zonePlaceholder, setZonePlaceholder] = useState(game.zonePlaceholder || 'e.g. 1234');

  // Display toggles
  const [isSlider, setIsSlider] = useState<boolean>(!!game.isSlider);
  const [isFeatured, setIsFeatured] = useState<boolean>(game.isFeatured !== false);
  const [isTopSelling, setIsTopSelling] = useState<boolean>(!!game.isTopSelling);

  // Packages state
  const [packages, setPackages] = useState<GamePackage[]>(() => {
    return Array.isArray(game.packages) ? [...game.packages] : [];
  });

  // Package adder state
  const [newPkgLabel, setNewPkgLabel] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState<number | ''>('');
  const [newPkgBonus, setNewPkgBonus] = useState('');

  // Editing existing package inline
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editingPkgLabel, setEditingPkgLabel] = useState('');
  const [editingPkgPrice, setEditingPkgPrice] = useState<number | ''>('');
  const [editingPkgBonus, setEditingPkgBonus] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset form when target game changes
  useEffect(() => {
    if (game) {
      setName(game.name || game.title || '');
      setCategory(game.category || 'Top Up');
      setImage(game.image || '');
      setBannerUrl(game.bannerUrl || '');
      setBadge(game.badge || '');
      setCurrencyName(game.currencyName || 'Diamonds');
      setDeliverySpeed(game.deliverySpeed || 'Instant (1-5 Mins)');
      setDescription(game.description || '');
      setIdTypeLabel(game.idTypeLabel || 'Player ID (UID)');
      setIdPlaceholder(game.idPlaceholder || 'Enter your in-game User ID');
      setHasServerZone(!!game.hasServerZone);
      setZoneLabel(game.zoneLabel || 'Server / Zone ID');
      setZonePlaceholder(game.zonePlaceholder || 'e.g. 1234');
      setIsSlider(!!game.isSlider);
      setIsFeatured(game.isFeatured !== false);
      setIsTopSelling(!!game.isTopSelling);
      setPackages(Array.isArray(game.packages) ? [...game.packages] : []);
      setErrorMsg('');
    }
  }, [game]);

  const handleAddPackage = () => {
    if (!newPkgLabel.trim()) {
      setErrorMsg('Package label is required');
      return;
    }
    if (!newPkgPrice || Number(newPkgPrice) <= 0) {
      setErrorMsg('Please specify a valid price greater than 0');
      return;
    }

    const newPackage: GamePackage = {
      id: `pkg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      label: newPkgLabel.trim(),
      price: Number(newPkgPrice),
      bonus: newPkgBonus.trim() || undefined,
      inStock: true
    };

    setPackages(prev => [...prev, newPackage]);
    setNewPkgLabel('');
    setNewPkgPrice('');
    setNewPkgBonus('');
    setErrorMsg('');
  };

  const handleStartEditPackage = (pkg: GamePackage) => {
    setEditingPkgId(pkg.id);
    setEditingPkgLabel(pkg.label || '');
    setEditingPkgPrice(pkg.price);
    setEditingPkgBonus(pkg.bonus || '');
  };

  const handleSaveEditedPackage = () => {
    if (!editingPkgId) return;
    if (!editingPkgLabel.trim()) {
      setErrorMsg('Package label cannot be empty');
      return;
    }
    if (!editingPkgPrice || Number(editingPkgPrice) <= 0) {
      setErrorMsg('Price must be greater than 0');
      return;
    }

    setPackages(prev =>
      prev.map(p =>
        p.id === editingPkgId
          ? {
              ...p,
              label: editingPkgLabel.trim(),
              price: Number(editingPkgPrice),
              bonus: editingPkgBonus.trim() || undefined
            }
          : p
      )
    );
    setEditingPkgId(null);
    setEditingPkgLabel('');
    setEditingPkgPrice('');
    setEditingPkgBonus('');
    setErrorMsg('');
  };

  const handleDeletePackage = (pkgId: string) => {
    if (packages.length <= 1) {
      if (!confirm('This game will have 0 packages left. Proceed?')) {
        return;
      }
    }
    setPackages(prev => prev.filter(p => p.id !== pkgId));
    if (editingPkgId === pkgId) {
      setEditingPkgId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Product name cannot be empty');
      setActiveTab('info');
      return;
    }

    if (packages.length === 0) {
      setErrorMsg('Please add at least one package for this game');
      setActiveTab('packages');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');

    try {
      const finalCategory = customCategory.trim() ? customCategory.trim() : category;

      await onSave(game.id, {
        name: name.trim(),
        title: name.trim(),
        category: finalCategory,
        image: image.trim() || game.image,
        bannerUrl: bannerUrl.trim() || undefined,
        badge: badge.trim() || undefined,
        currencyName: currencyName.trim() || undefined,
        deliverySpeed: deliverySpeed.trim() || undefined,
        description: description.trim() || undefined,
        idTypeLabel: idTypeLabel.trim() || undefined,
        idPlaceholder: idPlaceholder.trim() || undefined,
        hasServerZone,
        zoneLabel: hasServerZone ? zoneLabel.trim() : undefined,
        zonePlaceholder: hasServerZone ? zonePlaceholder.trim() : undefined,
        isSlider,
        isFeatured,
        isTopSelling,
        packages
      });

      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save product changes');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div 
        id="edit-product-modal-container"
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]"
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-12 h-14 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 shrink-0">
              <img 
                src={image || game.image} 
                alt={name} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-indigo-600/20 text-indigo-400 text-[10px] font-mono font-bold uppercase">
                  ID: {game.id}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  {packages.length} packages
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white truncate">
                Edit Product: {game.name}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors shrink-0"
            title="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-slate-800 bg-slate-950/40 px-6 overflow-x-auto shrink-0 gap-2 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'info'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Basic Info</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('packages')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'packages'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Packages ({packages.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('media')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'media'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Images & Display</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'credentials'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Target ID Setup</span>
          </button>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-rose-400 hover:text-rose-200">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: BASIC INFO */}
          {activeTab === 'info' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                  Product / Game Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Free Fire Diamond Top Up"
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      if (e.target.value !== 'Other') setCustomCategory('');
                    }}
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="Other">Other / Custom</option>
                  </select>
                  {category === 'Other' && (
                    <input
                      type="text"
                      placeholder="Type custom category..."
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className="mt-2 w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    Currency Label
                  </label>
                  <input
                    type="text"
                    value={currencyName}
                    onChange={(e) => setCurrencyName(e.target.value)}
                    placeholder="e.g. Diamonds, UC, Robux, Coins"
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    Badge / Tag (Optional)
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="e.g. HOT, 10% OFF, POPULAR, INSTANT"
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    Estimated Delivery Speed
                  </label>
                  <input
                    type="text"
                    value={deliverySpeed}
                    onChange={(e) => setDeliverySpeed(e.target.value)}
                    placeholder="e.g. Instant (1-5 Mins)"
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                  Order Instructions & Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Instructions shown to customers during top-up..."
                  className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                />
              </div>
            </div>
          )}

          {/* TAB 2: PACKAGES & PRICING */}
          {activeTab === 'packages' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-slate-300 tracking-wider">
                  Recharge Packages ({packages.length})
                </h3>
                <span className="text-[11px] text-slate-500 font-mono">
                  Prices in Bangladeshi Taka (৳ BDT)
                </span>
              </div>

              {/* Package List */}
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {packages.length > 0 ? (
                  packages.map((pkg, idx) => {
                    const isBeingEdited = editingPkgId === pkg.id;

                    if (isBeingEdited) {
                      return (
                        <div key={pkg.id} className="p-3 bg-slate-950 border-2 border-indigo-500/60 rounded-2xl space-y-3">
                          <p className="text-[10px] font-mono font-bold text-indigo-400 uppercase">Editing Package #{idx + 1}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              placeholder="Label (e.g. 100 Diamonds)"
                              value={editingPkgLabel}
                              onChange={(e) => setEditingPkgLabel(e.target.value)}
                              className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-bold"
                            />
                            <input
                              type="number"
                              placeholder="Price ৳"
                              value={editingPkgPrice}
                              onChange={(e) => setEditingPkgPrice(Number(e.target.value))}
                              className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-indigo-400 text-xs font-mono font-bold"
                            />
                            <input
                              type="text"
                              placeholder="Bonus (e.g. +10 Bonus)"
                              value={editingPkgBonus}
                              onChange={(e) => setEditingPkgBonus(e.target.value)}
                              className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-300 text-xs"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={handleSaveEditedPackage}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                            >
                              Update Package
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPkgId(null)}
                              className="px-3 py-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={pkg.id || idx}
                        className="p-3 bg-slate-950/80 border border-slate-800/90 rounded-2xl flex items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-400 font-mono text-[10px] flex items-center justify-center font-bold">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-white font-bold text-xs truncate">{pkg.label || pkg.name}</p>
                            {pkg.bonus && (
                              <p className="text-emerald-400 text-[10px] font-medium">{pkg.bonus}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono font-black text-indigo-400 text-sm">
                            ৳{pkg.price}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleStartEditPackage(pkg)}
                              className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Edit package"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePackage(pkg.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Delete package"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-slate-500 border border-dashed border-slate-800 rounded-2xl text-xs">
                    No packages added yet. Add at least one package below.
                  </div>
                )}
              </div>

              {/* Add New Package Form */}
              <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl space-y-3">
                <h4 className="text-[11px] font-black uppercase text-indigo-400 flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Package</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Package Label (e.g. 520 Diamonds)"
                    value={newPkgLabel}
                    onChange={(e) => setNewPkgLabel(e.target.value)}
                    className="px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Price in ৳ (e.g. 420)"
                    value={newPkgPrice}
                    onChange={(e) => setNewPkgPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-mono focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Bonus Tag (Optional, e.g. +40 Bonus)"
                    value={newPkgBonus}
                    onChange={(e) => setNewPkgBonus(e.target.value)}
                    className="px-3.5 py-2.5 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs focus:outline-none"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleAddPackage}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Append Package</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MEDIA & DISPLAY */}
          {activeTab === 'media' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                  Main Thumbnail Image (Photo Upload OR Image URL) *
                </label>
                <div className="space-y-2">
                  <div className="flex gap-3 items-center">
                    <input
                      type="url"
                      required
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      placeholder="Paste Image URL (https://...)"
                      className="flex-1 px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-mono focus:outline-none transition-colors"
                    />
                    <label className="px-4 py-3 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0">
                      <Camera className="w-4 h-4" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setImage(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 shrink-0">
                      <img 
                        src={image} 
                        alt="Thumbnail preview" 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                  Detail Page Hero Banner (Photo Upload OR Image URL)
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="url"
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="https://... (wide 16:9 banner)"
                    className="flex-1 px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-mono focus:outline-none transition-colors"
                  />
                  <label className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shrink-0">
                    <Camera className="w-4 h-4" />
                    <span>Upload Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setBannerUrl(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Display Switches */}
              <div className="space-y-3 pt-3 border-t border-slate-800">
                <h4 className="text-xs font-black uppercase text-slate-300">Catalog Visibility Options</h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center justify-between cursor-pointer hover:border-slate-700 transition-colors">
                    <div>
                      <p className="text-xs font-bold text-white">Hero Slider</p>
                      <p className="text-[10px] text-slate-400">Showcase in top slider</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSlider}
                      onChange={(e) => setIsSlider(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 cursor-pointer"
                    />
                  </label>

                  <label className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center justify-between cursor-pointer hover:border-slate-700 transition-colors">
                    <div>
                      <p className="text-xs font-bold text-white">Featured Product</p>
                      <p className="text-[10px] text-slate-400">Display on home grid</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 cursor-pointer"
                    />
                  </label>

                  <label className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-center justify-between cursor-pointer hover:border-slate-700 transition-colors">
                    <div>
                      <p className="text-xs font-bold text-white">Top Selling</p>
                      <p className="text-[10px] text-slate-400">Hot selling badge</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isTopSelling}
                      onChange={(e) => setIsTopSelling(e.target.checked)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CREDENTIALS / TARGET ID SETUP */}
          {activeTab === 'credentials' && (
            <div className="space-y-4">
              <div className="p-4 bg-indigo-600/10 border border-indigo-500/20 rounded-2xl">
                <p className="text-xs text-indigo-300 font-medium leading-relaxed">
                  Configure what player credentials are required from the buyer when placing an order for this game (e.g. Player ID, Zone ID, or Account credentials).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    User Identifier Label
                  </label>
                  <input
                    type="text"
                    value={idTypeLabel}
                    onChange={(e) => setIdTypeLabel(e.target.value)}
                    placeholder="e.g. Player ID / UID / Riot ID"
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1.5">
                    Placeholder Hint
                  </label>
                  <input
                    type="text"
                    value={idPlaceholder}
                    onChange={(e) => setIdPlaceholder(e.target.value)}
                    placeholder="e.g. Enter your 8-10 digit UID"
                    className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-xl text-white text-xs font-medium focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Server / Zone ID Toggle */}
              <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-4">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-white">Requires Server or Zone ID</p>
                    <p className="text-[10px] text-slate-400">
                      Enable if this game needs both a Player ID and a Zone/Server ID (e.g. Mobile Legends)
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasServerZone}
                    onChange={(e) => setHasServerZone(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 cursor-pointer"
                  />
                </label>

                {hasServerZone && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Zone / Server Label
                      </label>
                      <input
                        type="text"
                        value={zoneLabel}
                        onChange={(e) => setZoneLabel(e.target.value)}
                        placeholder="e.g. Zone ID / Server"
                        className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        Zone Placeholder
                      </label>
                      <input
                        type="text"
                        value={zonePlaceholder}
                        onChange={(e) => setZonePlaceholder(e.target.value)}
                        placeholder="e.g. 1234 (Zone)"
                        className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-white text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-4 border-t border-slate-800 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500 font-mono">
              Changes will sync live to <span className="text-emerald-400 font-bold">Firebase Firestore</span>.
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="flex-1 sm:flex-initial px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 sm:flex-initial px-7 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving to Cloud...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
