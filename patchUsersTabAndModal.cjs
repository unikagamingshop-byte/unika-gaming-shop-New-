const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminPanel.tsx', 'utf8');

const oldUsersTab = `      {/* TAB: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Registered Users ({users.length})</h2>
              <p className="text-slate-400 text-xs">View all customers and manage their wallet balances.</p>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/50 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">User</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Contact</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Joined</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Wallet Balance</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="p-4">
                        <p className="text-white font-bold">{u.name}</p>
                        <p className="text-slate-400 text-xs font-mono">{u.email}</p>
                      </td>
                      <td className="p-4 text-slate-300">
                        {u.whatsapp || u.phone || '-'}
                      </td>
                      <td className="p-4 text-slate-400 text-xs">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : (u.joinDate || '-')}
                      </td>
                      <td className="p-4 text-right">
                        <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg font-bold font-mono text-sm border border-emerald-500/20">
                          ৳{u.walletBalance || 0}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setAdjustEmail(u.email);
                            setShowAdjustModal(true);
                          }}
                          className="px-3 py-1.5 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/30 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                        >
                          Adjust Balance
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-500">
                        No registered users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}`;

const newUsersTab = `      {/* TAB: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white">Registered Users ({users.length})</h2>
              <p className="text-slate-400 text-xs">View full customer profiles, edit user details, passwords & wallet balances.</p>
            </div>

            {/* Search Input */}
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Search name, email, phone..."
                className="w-full pl-9 pr-8 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
              {userSearchQuery && (
                <button
                  onClick={() => setUserSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Users</p>
                <p className="text-xl font-black text-white">{users.length}</p>
              </div>
              <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total User Balances</p>
                <p className="text-xl font-black text-emerald-400">৳{totalUserBalances.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Wallet className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total User Orders</p>
                <p className="text-xl font-black text-amber-400">{orders.length}</p>
              </div>
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-950/50 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">User Profile</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Contact Info</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Password</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px]">Joined</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Wallet Balance</th>
                    <th className="p-4 font-bold uppercase tracking-wider text-[10px] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredUsers.map((u) => {
                    const isPassRevealed = !!revealedUserPasswords[u.id];
                    const userPhoto = u.photo || u.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + u.name;

                    return (
                      <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={userPhoto}
                              alt={u.name}
                              className="w-10 h-10 rounded-full object-cover border border-slate-700 bg-slate-950 shrink-0"
                            />
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-white font-bold">{u.name}</p>
                                <span className="text-[9px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                                  {u.id}
                                </span>
                              </div>
                              <p className="text-slate-400 text-xs font-mono">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-slate-300 font-mono text-xs">
                          {u.whatsapp || u.phone || '-'}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-300">
                              {isPassRevealed ? (u.password || '(No pass set)') : '••••••••'}
                            </span>
                            {u.password && (
                              <button
                                type="button"
                                onClick={() => setRevealedUserPasswords(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                                className="text-slate-500 hover:text-indigo-400 p-1 rounded hover:bg-slate-800 transition-colors"
                                title={isPassRevealed ? "Hide Password" : "Show Password"}
                              >
                                {isPassRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-slate-400 text-xs">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : (u.joinDate || '-')}
                        </td>
                        <td className="p-4 text-right">
                          <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 rounded-lg font-bold font-mono text-sm border border-emerald-500/20">
                            ৳{u.walletBalance || 0}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditUser(u)}
                              className="px-3 py-1.5 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/30 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                              title="Edit User Info"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit / View</span>
                            </button>

                            <button
                              onClick={() => {
                                setAdjustEmail(u.email);
                                setShowAdjustModal(true);
                              }}
                              className="px-2.5 py-1.5 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white border border-emerald-500/30 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                              title="Adjust Wallet Balance"
                            >
                              <Zap className="w-3 h-3" />
                              <span>Balance</span>
                            </button>

                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 bg-slate-800 text-slate-400 hover:bg-rose-600/20 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 rounded-lg transition-all cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        {userSearchQuery ? \`No users matching "\${userSearchQuery}"\` : 'No registered users found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}`;

if (code.includes(oldUsersTab)) {
  code = code.replace(oldUsersTab, newUsersTab);
  console.log("Replaced users tab!");
} else {
  console.log("Old users tab string not matched directly, attempting regex match.");
  const usersTabRegex = /\{\/\* TAB: USERS MANAGEMENT \*\}[\s\S]*?\{activeTab === 'users' && \([\s\S]*?\n        <\/div>\n      \)\}/;
  if (usersTabRegex.test(code)) {
    code = code.replace(usersTabRegex, newUsersTab);
    console.log("Regex replaced users tab!");
  } else {
    console.log("Regex failed to match users tab.");
  }
}

// 4. Add EditUserModal at end of file before </div>
const modalCode = `
      {/* MODAL: EDIT & VIEW USER INFO */}
      {showEditUserModal && editingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={editUserPhoto || editingUser.photo || editingUser.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + editingUser.name}
                  alt={editingUser.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-indigo-500/50 bg-slate-950 shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-black text-white">{editingUser.name}</h3>
                    <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 font-mono text-[10px] font-bold rounded-md border border-indigo-500/20">
                      {editingUser.id}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs font-mono">{editingUser.email}</p>
                  <p className="text-slate-500 text-[10px] mt-0.5">
                    Joined: {editingUser.createdAt ? new Date(editingUser.createdAt).toLocaleDateString() : (editingUser.joinDate || 'N/A')}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowEditUserModal(false);
                  setEditingUser(null);
                }}
                className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-800 gap-4">
              <button
                type="button"
                onClick={() => setEditUserTab('info')}
                className={\`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 \${
                  editUserTab === 'info'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }\`}
              >
                Profile & Security Info
              </button>

              <button
                type="button"
                onClick={() => setEditUserTab('orders')}
                className={\`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 \${
                  editUserTab === 'orders'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }\`}
              >
                Orders ({orders.filter(o => o.userEmail?.toLowerCase() === editingUser.email?.toLowerCase() || o.userId === editingUser.id).length})
              </button>

              <button
                type="button"
                onClick={() => setEditUserTab('topups')}
                className={\`pb-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 \${
                  editUserTab === 'topups'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }\`}
              >
                Wallet Top-Ups ({walletTopups.filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase()).length})
              </button>
            </div>

            {/* TAB 1: EDIT PROFILE & SECURITY */}
            {editUserTab === 'info' && (
              <form onSubmit={handleSaveUser} className="space-y-5">
                {/* Profile Photo Selection */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Profile Photo / Avatar
                  </label>
                  
                  <div className="flex flex-wrap gap-3">
                    {AVATAR_OPTIONS.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setEditUserPhoto(url)}
                        className={\`w-12 h-12 rounded-full overflow-hidden border-2 transition-all \${
                          editUserPhoto === url
                            ? 'border-indigo-500 scale-110 shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }\`}
                      >
                        <img src={url} alt="Avatar option" className="w-full h-full object-cover bg-slate-950" />
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <label className="flex items-center justify-center w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 border-dashed hover:border-indigo-500 rounded-xl text-slate-400 text-xs cursor-pointer transition-all hover:bg-slate-900 group">
                      <Camera className="w-4 h-4 mr-2 group-hover:text-indigo-400 transition-colors" />
                      <span className="group-hover:text-indigo-400 transition-colors">Upload Custom Photo File</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditUserPhoto(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={editUserName}
                      onChange={(e) => setEditUserName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={editUserEmail}
                      onChange={(e) => setEditUserEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">WhatsApp / Phone</label>
                    <input
                      type="tel"
                      value={editUserPhone}
                      onChange={(e) => setEditUserPhone(e.target.value)}
                      placeholder="e.g. 01700000000"
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Account Password</label>
                    <input
                      type="text"
                      value={editUserPassword}
                      onChange={(e) => setEditUserPassword(e.target.value)}
                      placeholder="User Password"
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-amber-300 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-300 mb-1">
                      Wallet Balance (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editUserBalance}
                      onChange={(e) => setEditUserBalance(Number(e.target.value))}
                      className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-emerald-400 text-sm font-bold font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-4 flex flex-wrap gap-3 border-t border-slate-800">
                  <button
                    type="submit"
                    disabled={isSavingUser}
                    className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg disabled:opacity-50"
                  >
                    {isSavingUser ? 'Saving Changes...' : 'Save User Info'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteUser(editingUser)}
                    className="px-4 py-3 bg-rose-600/20 text-rose-400 hover:bg-rose-600 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Delete Account
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEditUserModal(false);
                      setEditingUser(null);
                    }}
                    className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: USER ORDERS */}
            {editUserTab === 'orders' && (
              <div className="space-y-4">
                <div className="bg-slate-950/50 border border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Order ID</th>
                        <th className="p-3">Item</th>
                        <th className="p-3">Total</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {orders
                        .filter(o => o.userEmail?.toLowerCase() === editingUser.email?.toLowerCase() || o.userId === editingUser.id)
                        .map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-800/20">
                            <td className="p-3 font-mono font-bold text-indigo-400">{ord.id}</td>
                            <td className="p-3">
                              <p className="font-bold text-white">{ord.gameName}</p>
                              <p className="text-[10px] text-slate-400">{ord.packageName}</p>
                            </td>
                            <td className="p-3 font-mono font-bold text-emerald-400">৳{ord.totalPrice || ord.price}</td>
                            <td className="p-3">
                              <span className={\`px-2 py-0.5 rounded text-[10px] font-bold uppercase \${
                                ord.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                ord.status === 'Processing' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                ord.status === 'Cancelled' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                              }\`}>
                                {ord.status}
                              </span>
                            </td>
                            <td className="p-3 text-slate-400">{ord.date ? new Date(ord.date).toLocaleDateString() : '-'}</td>
                          </tr>
                        ))}
                      {orders.filter(o => o.userEmail?.toLowerCase() === editingUser.email?.toLowerCase() || o.userId === editingUser.id).length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            This user has not placed any orders yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: USER TOPUPS */}
            {editUserTab === 'topups' && (
              <div className="space-y-4">
                <div className="bg-slate-950/50 border border-slate-800 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-3">Trx ID</th>
                        <th className="p-3">Method</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {walletTopups
                        .filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase())
                        .map((t) => (
                          <tr key={t.id || t.trxId} className="hover:bg-slate-800/20">
                            <td className="p-3 font-mono font-bold text-indigo-400">{t.trxId}</td>
                            <td className="p-3 text-white font-bold">{t.platform}</td>
                            <td className="p-3 font-mono font-bold text-emerald-400">৳{t.amount}</td>
                            <td className="p-3">
                              <span className={\`px-2 py-0.5 rounded text-[10px] font-bold uppercase \${
                                t.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                t.status === 'Failed' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }\`}>
                                {t.status}
                              </span>
                            </td>
                            <td className="p-3 text-slate-400">{t.date ? new Date(t.date).toLocaleDateString() : '-'}</td>
                          </tr>
                        ))}
                      {walletTopups.filter(t => t.userEmail?.toLowerCase() === editingUser.email?.toLowerCase()).length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500">
                            No top-up history found for this user.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
`;

code = code.replace("      {showAdjustModal && (", modalCode + "\n      {showAdjustModal && (");

fs.writeFileSync('src/pages/AdminPanel.tsx', code);
console.log("AdminPanel updated with new Users tab and Edit User Modal!");
