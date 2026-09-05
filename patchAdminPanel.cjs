const fs = require('fs');
let code = fs.readFileSync('src/pages/AdminPanel.tsx', 'utf8');

// 1. Update imports
if (!code.includes('Camera,')) {
  code = code.replace("  Sparkles,", "  Sparkles,\n  Camera,");
}
if (!code.includes('User,')) {
  code = code.replace("import { \n  Game, ", "import { \n  User,\n  Game, ");
}
if (!code.includes("from '../data/initialData'")) {
  code = code.replace("import { EditProductModal } from '../components/EditProductModal';", "import { EditProductModal } from '../components/EditProductModal';\nimport { AVATAR_OPTIONS } from '../data/initialData';");
}

// 2. Destructure adminUpdateUser, adminDeleteUser
if (!code.includes('adminUpdateUser')) {
  code = code.replace("    users,\n    refreshData,", "    users,\n    adminUpdateUser,\n    adminDeleteUser,\n    refreshData,");
}

// 3. Add state variables for user management
const userStates = `  // User Management states
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [revealedUserPasswords, setRevealedUserPasswords] = useState<Record<string, boolean>>({});
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserPhone, setEditUserPhone] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [editUserBalance, setEditUserBalance] = useState<number>(0);
  const [editUserPhoto, setEditUserPhoto] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [editUserTab, setEditUserTab] = useState<'info' | 'orders' | 'topups'>('info');

  const handleOpenEditUser = (user: User) => {
    setEditingUser(user);
    setEditUserName(user.name || '');
    setEditUserEmail(user.email || '');
    setEditUserPhone(user.whatsapp ? String(user.whatsapp) : (user.phone ? String(user.phone) : ''));
    setEditUserPassword(user.password || '');
    setEditUserBalance(Number(user.walletBalance) || 0);
    setEditUserPhoto(user.photo || user.avatar || '');
    setEditUserTab('info');
    setShowEditUserModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingUser(true);
    try {
      const updates: Partial<User> = {
        name: editUserName.trim(),
        email: editUserEmail.trim(),
        whatsapp: editUserPhone.trim(),
        phone: editUserPhone.trim(),
        password: editUserPassword.trim(),
        walletBalance: Number(editUserBalance) || 0,
        photo: editUserPhoto,
        avatar: editUserPhoto
      };
      await adminUpdateUser(editingUser.id, updates);
      setShowEditUserModal(false);
      setEditingUser(null);
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (window.confirm(\`Are you sure you want to delete user "\${user.name}" (\${user.email})? This action cannot be undone.\`)) {
      await adminDeleteUser(user.id);
      if (editingUser?.id === user.id) {
        setShowEditUserModal(false);
        setEditingUser(null);
      }
    }
  };

  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return users;
    const q = userSearchQuery.toLowerCase().trim();
    return users.filter(u => 
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.whatsapp && String(u.whatsapp).toLowerCase().includes(q)) ||
      (u.phone && String(u.phone).toLowerCase().includes(q)) ||
      u.id.toLowerCase().includes(q)
    );
  }, [users, userSearchQuery]);

  const totalUserBalances = useMemo(() => {
    return users.reduce((acc, u) => acc + (Number(u.walletBalance) || 0), 0);
  }, [users]);
`;

if (!code.includes('handleOpenEditUser')) {
  code = code.replace("  // Chat Tab states", userStates + "\n  // Chat Tab states");
}

fs.writeFileSync('src/pages/AdminPanel.tsx', code);
console.log("States and helpers patched successfully.");
