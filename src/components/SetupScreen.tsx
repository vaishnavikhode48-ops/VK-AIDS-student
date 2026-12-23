import { Settings, ExternalLink, Terminal } from 'lucide-react';
import { Wordmark } from './Brand';

export function SetupScreen() {
  return (
    <div className="min-h-screen bg-[#F6F8FA] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-soft">
        <div className="flex items-center justify-between gap-4">
          <Wordmark variant="dark" />
          <span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-[#ECF2F6] text-[#3B5F7A]">
            <Settings className="w-5 h-5" />
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#1C2A36] tracking-tight">
          Connect your backend API
        </h1>
        <p className="mt-2 text-sm text-[#4E6273] leading-relaxed">
          This app loads all posts, comments, and admin actions from your deployed Google Apps
          Script Web App. Add your deployment URL to <code className="px-1.5 py-0.5 rounded bg-[#ECF2F6] text-[#1C2A36] font-mono text-xs">VITE_API_URL</code> to get started.
        </p>

        <div className="mt-5 rounded-2xl bg-[#1C2A36] text-[#E6EEF5] p-4 font-mono text-xs leading-relaxed overflow-x-auto">
          <div className="flex items-center gap-2 text-[#90B1CA] mb-2">
            <Terminal className="w-3.5 h-3.5" />
            <span>.env (or Vercel Environment Variables)</span>
          </div>
          <code className="block whitespace-nowrap">
            VITE_API_URL=https://script.google.com/macros/s/YOUR_ID/exec
          </code>
        </div>

        <ol className="mt-5 space-y-2.5 text-sm text-[#4E6273] list-decimal list-inside">
          <li>Deploy your existing <strong className="text-[#1C2A36]">Code.gs</strong> as a Web App (Execute as: Me, Access: Anyone).</li>
          <li>Copy the <strong className="text-[#1C2A36]">/exec</strong> Web App URL.</li>
          <li>Save it as <strong className="text-[#1C2A36]">VITE_API_URL</strong> in your local <code className="text-xs font-mono bg-[#ECF2F6] px-1 rounded">.env</code> file or Vercel project settings, then restart or redeploy.</li>
        </ol>

        <div className="mt-6 pt-5 border-t border-[#1C2A36]/8 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#64748B]">
            No data is stored locally in the app.
          </span>
          <a
            href="https://script.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <span>Open Apps Script</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
