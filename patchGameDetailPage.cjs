const fs = require('fs');
let code = fs.readFileSync('src/pages/GameDetailPage.tsx', 'utf8');

// 1. Remove EditProductModal import
code = code.replace("import { EditProductModal } from '../components/EditProductModal';", "");

// 2. Remove isEditingProduct state
code = code.replace("  const [isEditingProduct, setIsEditingProduct] = useState(false);", "");

// 3. Remove auto-selecting first package in useEffect
const oldEffect = `  // Sync package when game changes
  useEffect(() => {
    if (game?.packages && game.packages.length > 0) {
      setSelectedPackage(game.packages[0]);
    }
  }, [game]);`;

const newEffect = `  // Reset selected package when game changes so user must explicitly pick one
  useEffect(() => {
    setSelectedPackage(null);
  }, [game]);`;

code = code.replace(oldEffect, newEffect);

// 4. Remove Admin Edit Product Button
const adminBtnOld = `        {currentAdmin && (
          <button
            onClick={() => setIsEditingProduct(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-600 hover:text-white transition-all text-xs font-bold uppercase tracking-wider cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            <Edit className="w-4 h-4" />
            <span>Admin: Edit Product</span>
          </button>
        )}`;

code = code.replace(adminBtnOld, "");

// 5. Remove EditProductModal render at bottom
const editModalOld = `      {/* Admin Quick Edit Product Modal */}
      {currentAdmin && (
        <EditProductModal
          game={game}
          isOpen={isEditingProduct}
          onClose={() => setIsEditingProduct(false)}
          onSave={async (gameId, updatedData) => {
            await updateGame(gameId, updatedData);
            setIsEditingProduct(false);
          }}
        />
      )}`;

code = code.replace(editModalOld, "");

// 6. Wrap Step 2, Step 3, Payment & Place Order inside selectedPackage check
const step2Start = "        {/* Step 2: Account Credentials */}";

const step2Wrapped = `        {!selectedPackage ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 rounded-3xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/20">
              <Zap className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-white">Select a Recharge Package Above</h3>
              <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                Choose your desired package or currency top-up option above to unlock order details and payment methods.
              </p>
            </div>
          </div>
        ) : (
          <>
        {/* Step 2: Account Credentials */}`;

code = code.replace(step2Start, step2Wrapped);

// Close the wrapper before </form>
const formEnd = "      </form>";
const formEndWrapped = `          </>
        )}
      </form>`;

code = code.replace(formEnd, formEndWrapped);

fs.writeFileSync('src/pages/GameDetailPage.tsx', code);
console.log("GameDetailPage updated!");
