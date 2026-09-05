const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminPanel.tsx', 'utf8');

// Insert Promo Tab JSX before Wallet Tab
const walletTabStr = "{/* TAB 4: WALLET & BALANCE ADJUSTMENT */}";
const promoTabJSX = `      {/* TAB: PROMO CODES MANAGEMENT */}
      {activeTab === 'promocodes' && (
        <div className="space-y-6">
          {/* Header & Primary Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Tag className="w-5 h-5 text-indigo-400" />
                <span>Promo Code System ({promoCodes?.length || 0})</span>
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Manage permanent, limited-time (date ranged), and 1-time usage promotional discount codes.
              </p>
            </div>

            <button
              onClick={handleOpenCreatePromo}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Promo Code</span>
            </button>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Promo Codes</p>
                <p className="text-2xl font-black text-white mt-1">{promoCodes?.length || 0}</p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Ticket className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">1. Permanent Codes</p>
                <p className="text-2xl font-black text-indigo-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'permanent' && p.active).length || 0} Active
                </p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <InfinityIcon className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">2. Limited Time Codes</p>
                <p className="text-2xl font-black text-amber-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'limited_time' && p.active).length || 0} Active
                </p>
              </div>
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-400">3. 1-Time Codes</p>
                <p className="text-2xl font-black text-purple-300 mt-1">
                  {promoCodes?.filter(p => p.type === 'one_time' && p.active).length || 0} Available
                </p>
              </div>
              <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
                <Zap className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
              {(['All', 'permanent', 'limited_time', 'one_time'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setPromoTypeFilter(t)}
                  className={\`px-3.5 py-1.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer \${
                    promoTypeFilter === t
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }\`}
                >
                  {t === 'All' ? 'All Types' : t === 'permanent' ? '1. Permanent' : t === 'limited_time' ? '2. Limited Time' : '3. 1-Time'}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={promoSearchQuery}
                onChange={(e) => setPromoSearchQuery(e.target.value)}
                placeholder="Search promo code..."
                className="w-full pl-9 pr-8 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {promoSearchQuery && (
                <button
                  onClick={() => setPromoSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Table of Promo Codes */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/60 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Promo Code</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">System Type</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Discount Value</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Validity / Date Window</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Usage Count</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Min Order</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Status</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredPromoCodes.map((p) => {
                    const isExpired = p.type === 'limited_time' && p.endDate && new Date() > new Date(p.endDate);
                    const isNotStarted = p.type === 'limited_time' && p.startDate && new Date() < new Date(p.startDate);
                    const isExhausted = p.type === 'one_time' && (p.usageCount || 0) >= (p.maxUses || 1);

                    return (
                      <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 bg-indigo-500/10 text-indigo-300 font-mono font-black text-sm rounded-xl border border-indigo-500/30 tracking-wider">
                              {p.code}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">
                          {p.type === 'permanent' && (
                            <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-400 rounded-lg text-xs font-bold border border-indigo-500/20 flex items-center gap-1.5 w-fit">
                              <InfinityIcon className="w-3.5 h-3.5" />
                              <span>Permanent</span>
                            </span>
                          )}
                          {p.type === 'limited_time' && (
                            <span className="px-2.5 py-1 bg-amber-500/10 text-amber-400 rounded-lg text-xs font-bold border border-amber-500/20 flex items-center gap-1.5 w-fit">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Limited Time</span>
                            </span>
                          )}
                          {p.type === 'one_time' && (
                            <span className="px-2.5 py-1 bg-purple-500/10 text-purple-400 rounded-lg text-xs font-bold border border-purple-500/20 flex items-center gap-1.5 w-fit">
                              <Zap className="w-3.5 h-3.5" />
                              <span>1-Time Use</span>
                            </span>
                          )}
                        </td>

                        <td className="p-4">
                          <span className="font-mono font-bold text-emerald-400 text-sm">
                            {p.discountType === 'percentage' ? \`\${p.discountValue}% OFF\` : \`৳\${p.discountValue} OFF\`}
                          </span>
                          {p.discountType === 'percentage' && p.maxDiscountAmount ? (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                              Max ৳{p.maxDiscountAmount} cap
                            </p>
                          ) : null}
                        </td>

                        <td className="p-4 text-xs font-mono">
                          {p.type === 'permanent' && (
                            <span className="text-slate-400">Always Valid</span>
                          )}
                          {p.type === 'limited_time' && (
                            <div className="space-y-0.5">
                              <p className="text-slate-300">
                                <strong className="text-slate-500">From:</strong> {p.startDate ? new Date(p.startDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Now'}
                              </p>
                              <p className="text-slate-300">
                                <strong className="text-slate-500">To:</strong> {p.endDate ? new Date(p.endDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'No End'}
                              </p>
                              {isExpired && (
                                <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">Expired</span>
                              )}
                              {isNotStarted && (
                                <span className="text-[10px] text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">Upcoming</span>
                              )}
                            </div>
                          )}
                          {p.type === 'one_time' && (
                            <span className={isExhausted ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                              {isExhausted ? 'Exhausted (Used)' : 'Single Use Available'}
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-xs font-mono text-slate-300">
                          <span className="font-bold text-white">{p.usageCount || 0}</span>
                          {p.type === 'one_time' ? ' / 1' : p.maxUses ? \` / \${p.maxUses}\` : ' uses'}
                        </td>

                        <td className="p-4 text-xs font-mono">
                          {p.minOrderAmount ? (
                            <span className="text-amber-400 font-bold">৳{p.minOrderAmount}</span>
                          ) : (
                            <span className="text-slate-500">No Minimum</span>
                          )}
                        </td>

                        <td className="p-4">
                          <button
                            onClick={() => handleTogglePromoActive(p)}
                            className={\`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer border \${
                              p.active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300'
                            }\`}
                          >
                            {p.active ? 'Active' : 'Disabled'}
                          </button>
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditPromo(p)}
                              className="p-1.5 bg-slate-800 text-indigo-400 hover:bg-indigo-600 hover:text-white rounded-lg transition-all border border-slate-700 cursor-pointer"
                              title="Edit Promo Code"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDeletePromo(p)}
                              className="p-1.5 bg-slate-800 text-slate-400 hover:bg-rose-600 hover:text-white rounded-lg transition-all border border-slate-700 cursor-pointer"
                              title="Delete Promo Code"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPromoCodes.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        {promoSearchQuery ? \`No promo codes matching "\${promoSearchQuery}"\` : 'No promo codes set up yet. Click "Create Promo Code" to add one.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

`;

code = code.replace(walletTabStr, promoTabJSX + "\n      " + walletTabStr);

// Insert Promo Modal before showAdjustModal
const adjustModalStr = "{showAdjustModal && (";
const promoModalJSX = `
      {/* MODAL: CREATE / EDIT PROMO CODE */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
                  <Tag className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">
                    {editingPromo ? 'Edit Promo Code' : 'Create New Promo Code'}
                  </h3>
                  <p className="text-slate-400 text-xs">
                    Configure discount values and choose 1 of the 3 system types.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowPromoModal(false)}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePromoCodeSubmit} className="space-y-5">
              {/* Promo Code Input */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Promo Code Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formPromoCode}
                  onChange={(e) => setFormPromoCode(e.target.value.toUpperCase().replace(/\\s+/g, ''))}
                  placeholder="e.g. SUMMER2026 or UNIKA50"
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl text-white font-mono text-base font-bold uppercase tracking-wider focus:outline-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Code will automatically convert to uppercase without spaces.
                </p>
              </div>

              {/* 3 System Types Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Choose Promo Code Type <span className="text-rose-500">*</span>
                </label>

                <div className="grid grid-cols-1 gap-2.5">
                  {/* Option 1: Permanent */}
                  <div
                    onClick={() => setFormPromoType('permanent')}
                    className={\`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 \${
                      formPromoType === 'permanent'
                        ? 'bg-indigo-600/15 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }\`}
                  >
                    <div className={\`p-2 rounded-xl mt-0.5 \${formPromoType === 'permanent' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-500'}\`}>
                      <InfinityIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">1. Permanent Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Never expires. Can be redeemed unlimited times by customers.
                      </p>
                    </div>
                  </div>

                  {/* Option 2: Limited Time */}
                  <div
                    onClick={() => setFormPromoType('limited_time')}
                    className={\`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 \${
                      formPromoType === 'limited_time'
                        ? 'bg-amber-600/15 border-amber-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }\`}
                  >
                    <div className={\`p-2 rounded-xl mt-0.5 \${formPromoType === 'limited_time' ? 'bg-amber-600 text-white' : 'bg-slate-900 text-slate-500'}\`}>
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">2. Limited Time Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Has a Start Date & End Date. Usable only within this timeframe.
                      </p>
                    </div>
                  </div>

                  {/* Option 3: 1-Time */}
                  <div
                    onClick={() => setFormPromoType('one_time')}
                    className={\`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 \${
                      formPromoType === 'one_time'
                        ? 'bg-purple-600/15 border-purple-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                    }\`}
                  >
                    <div className={\`p-2 rounded-xl mt-0.5 \${formPromoType === 'one_time' ? 'bg-purple-600 text-white' : 'bg-slate-900 text-slate-500'}\`}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-xs text-white">3. 1-Time Promo Code</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Single use code. Expires permanently after 1 customer redeems it.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={formDiscountType}
                    onChange={(e) => setFormDiscountType(e.target.value as DiscountType)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-bold focus:outline-none focus:border-indigo-500"
                  >
                    <option value="percentage">Percentage (% OFF)</option>
                    <option value="fixed">Fixed Amount (৳ OFF)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Discount Value ({formDiscountType === 'percentage' ? '%' : '৳'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 text-sm font-bold font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Limited Time Date Settings */}
              {formPromoType === 'limited_time' && (
                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl space-y-3">
                  <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>Limited Time Schedule Settings</span>
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        Start Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={formStartDate}
                        onChange={(e) => setFormStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                        End Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Min Order & Max Discount Cap */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Min Order Required (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMinOrderAmount}
                    onChange={(e) => setFormMinOrderAmount(Number(e.target.value))}
                    placeholder="0 for no min"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Leave 0 for no minimum</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Max Discount Cap (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formMaxDiscountAmount}
                    onChange={(e) => setFormMaxDiscountAmount(Number(e.target.value))}
                    placeholder="0 for no cap"
                    disabled={formDiscountType === 'fixed'}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs font-mono focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Cap for % discount</p>
                </div>
              </div>

              {/* Status Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-slate-950 rounded-2xl border border-slate-800">
                <div>
                  <p className="text-xs font-bold text-white">Enable Promo Code</p>
                  <p className="text-[10px] text-slate-400">Allow customers to redeem this code during checkout</p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formPromoActive}
                    onChange={(e) => setFormPromoActive(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 flex gap-3">
                <button
                  type="submit"
                  disabled={isSavingPromo}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {isSavingPromo ? 'Saving...' : editingPromo ? 'Update Promo Code' : 'Create Promo Code'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowPromoModal(false)}
                  className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
`;

code = code.replace(adjustModalStr, promoModalJSX + "\n      " + adjustModalStr);

fs.writeFileSync('src/pages/AdminPanel.tsx', code);
console.log("AdminPanel updated with Promo Code Tab and Modal!");
