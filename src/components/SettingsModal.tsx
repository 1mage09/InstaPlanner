import { Check, Moon, Sun, X } from 'lucide-react';
import { ACCENT_PRESETS, LANGUAGE_OPTIONS } from '../data/sampleData';
import type { AccentPresetId, AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
}: SettingsModalProps) {
  if (!isOpen) return null;

  const accentEntries = Object.entries(ACCENT_PRESETS) as Array<
    [AccentPresetId, (typeof ACCENT_PRESETS)[AccentPresetId]]
  >;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#14111E]/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E2F0] dark:border-[#2C283B]">
          <h2 id="settings-modal-title" className="font-display text-lg font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
            Workspace Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#6E6885] hover:text-[#1E1B2E] dark:text-[#9E97B5] dark:hover:text-[#F2EFF9] hover:bg-[#F5F1FB] dark:hover:bg-[#242034] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Appearance */}
          <div>
            <label className="block text-sm font-medium text-[#1E1B2E] dark:text-[#F2EFF9] mb-2">
              Appearance
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F4F0FA] dark:bg-[#13111C] rounded-xl">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#1E1B2E] shadow-xs'
                    : 'text-[#6E6885] dark:text-[#9E97B5] hover:text-[#1E1B2E] dark:hover:text-[#F2EFF9]'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>Light mode</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#252136] text-[#F2EFF9] shadow-xs'
                    : 'text-[#6E6885] dark:text-[#9E97B5] hover:text-[#1E1B2E] dark:hover:text-[#F2EFF9]'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
                <span>Dark mode</span>
              </button>
            </div>
          </div>

          {/* Pastel Accent Colour */}
          <div>
            <label className="block text-sm font-medium text-[#1E1B2E] dark:text-[#F2EFF9] mb-2">
              Pastel Accent Colour
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {accentEntries.map(([id, preset]) => {
                const selected = settings.accent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, accent: id })}
                    className={`min-h-[44px] flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#1E1B2E] dark:border-[#F2EFF9] bg-[#F6F3FB] dark:bg-[#231F32] text-[#1E1B2E] dark:text-[#F2EFF9]'
                        : 'border-[#E8E2F0] dark:border-[#2C283B] text-[#6E6885] dark:text-[#9E97B5] hover:border-[#D4CBE6] dark:hover:border-[#3D3752]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center border border-black/10"
                      style={{ backgroundColor: preset.accent, color: preset.fg }}
                    >
                      {selected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    </span>
                    <span className="truncate max-w-full">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Output Language */}
          <div>
            <label
              htmlFor="settings-language"
              className="block text-sm font-medium text-[#1E1B2E] dark:text-[#F2EFF9] mb-1.5"
            >
              Output Language
            </label>
            <p className="text-xs text-[#6E6885] dark:text-[#9E97B5] mb-2">
              All generated audits, captions, hooks, and calendar plans will be written in this language.
            </p>
            <select
              id="settings-language"
              value={settings.language}
              onChange={(e) => onUpdateSettings({ ...settings, language: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-[#E8E2F0] dark:border-[#2C283B] flex justify-end bg-[#FAF8FC] dark:bg-[#14121E]/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-accent text-sm font-semibold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
