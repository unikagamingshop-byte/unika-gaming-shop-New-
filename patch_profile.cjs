const fs = require('fs');
let code = fs.readFileSync('src/pages/ProfilePage.tsx', 'utf8');

// 1. Add import AVATAR_OPTIONS
code = code.replace("import { useApp } from '../context/AppContext';", "import { useApp } from '../context/AppContext';\nimport { AVATAR_OPTIONS } from '../data/initialData';");

// 2. Add editPhoto state
code = code.replace(
"  const [editPhone, setEditPhone] = useState(currentUser?.phone || currentUser?.whatsapp || '');",
"  const [editPhone, setEditPhone] = useState(currentUser?.phone || currentUser?.whatsapp || '');\n  const [editPhoto, setEditPhoto] = useState(currentUser?.avatar || currentUser?.photo || '');"
);

// 3. Add to updates
code = code.replace(
`        whatsapp: editPhone.trim()
      };`,
`        whatsapp: editPhone.trim(),
        photo: editPhoto.trim(),
        avatar: editPhoto.trim()
      };`
);

// 4. Add UI for photo right before password
const uiToAdd = `            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Profile Photo
              </label>
              
              <div className="flex flex-wrap gap-4 mb-2">
                {AVATAR_OPTIONS.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setEditPhoto(url)}
                    className={\`w-14 h-14 rounded-full overflow-hidden border-2 transition-all \${editPhoto === url ? 'border-indigo-500 scale-110 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'border-transparent opacity-60 hover:opacity-100 hover:scale-105'}\`}
                  >
                    <img src={url} alt="Avatar option" className="w-full h-full object-cover bg-slate-800" />
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={editPhoto}
                onChange={(e) => setEditPhoto(e.target.value)}
                placeholder="Or paste a custom image URL..."
                className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 focus:border-indigo-500 rounded-2xl text-white text-sm focus:outline-none"
              />
            </div>

            <div className="space-y-2">`;

code = code.replace(`            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Change Password (Leave blank to keep current)`, uiToAdd + `
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Change Password (Leave blank to keep current)`);

fs.writeFileSync('src/pages/ProfilePage.tsx', code);
