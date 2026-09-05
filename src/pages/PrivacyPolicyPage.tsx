import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PrivacyPolicyPage: React.FC = () => {
  const { settings } = useApp();

  const customText = settings?.privacyPolicyText;

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 text-xs font-black uppercase tracking-widest">
          <ShieldCheck className="w-3.5 h-3.5" />
          Data Security & Compliance
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
          PRIVACY POLICY
        </h1>
        <p className="text-slate-400 text-sm sm:text-base">
          Official privacy policy and security standards for Unika Gaming Shop users.
        </p>
      </div>

      {/* Main Content Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl text-slate-300 text-sm leading-relaxed">
        {customText ? (
          <div className="whitespace-pre-wrap font-sans text-slate-200 space-y-4 leading-relaxed">
            {customText}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-white font-black text-lg">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                  1
                </div>
                <h2>Information We Collect</h2>
              </div>
              <p>
                When placing an order or registering an account on Unika Gaming Shop, we collect essential operational data including your full name, email address, WhatsApp contact number, and in-game credentials (such as Player ID, Zone ID, or Riot ID). This data is strictly used for order delivery and customer service dispatch.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-white font-black text-lg">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                  2
                </div>
                <h2>In-Game Account Credentials</h2>
              </div>
              <p>
                For specialized services requiring direct transfer (such as Roblox Robux or premium subscriptions), we temporarily process login credentials. All sensitive fields are transmitted over TLS encryption and handled exclusively by automated fulfillment bots or authorized personnel.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-white font-black text-lg">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                  3
                </div>
                <h2>Payment & Transaction Verification</h2>
              </div>
              <p>
                We accept local mobile banking channels in Bangladesh including bKash, Nagad, and Upay. Transaction IDs (TrxID) submitted by customers are checked against provider ledgers solely to confirm receipt of funds. Unika Gaming Shop does not store your mobile banking PINs.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-white font-black text-lg">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                  4
                </div>
                <h2>Data Sharing & Third-Party Disclosure</h2>
              </div>
              <p>
                Unika Gaming Shop does not sell, trade, or rent user personal identification information to third parties. Data is only communicated with game publishers and verification gateways for fulfilling authorized digital orders.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-white font-black text-lg">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xs">
                  5
                </div>
                <h2>Contact & Support</h2>
              </div>
              <p>
                If you have questions regarding this Privacy Policy, please reach out via our 24/7 Live Support Desk or WhatsApp (+880 1410-537867).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
