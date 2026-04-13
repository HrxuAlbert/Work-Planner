import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';
import { AIProvider } from '../../shared/types';
import { cn, minutesToHuman } from '../lib/utils';
import { Check, Loader2, AlertCircle, Wifi, WifiOff, Eye, EyeOff } from 'lucide-react';

export default function Settings() {
  const { settings, updateSettings } = useAppStore();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleProviderChange = async (provider: AIProvider) => {
    await updateSettings({ aiProvider: provider });
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await window.api.testAIConnection();
      setTestResult(result);
    } catch (e: any) {
      setTestResult({ ok: false, message: e.message });
    }
    setTesting(false);
  };

  const handleSave = async (updates: Partial<typeof settings>) => {
    setSaving(true);
    await updateSettings(updates);
    setSaving(false);
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="drag-region">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">Settings</h1>
      </div>

      {/* AI Provider */}
      <section className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">AI Provider</h2>

        <div className="grid grid-cols-3 gap-2">
          {([
            { id: 'none', label: 'None', desc: 'Manual only' },
            { id: 'openai', label: 'OpenAI', desc: 'GPT-4o, etc.' },
            { id: 'ollama', label: 'Ollama', desc: 'Local LLM' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              onClick={() => handleProviderChange(opt.id)}
              className={cn(
                'p-3 rounded-lg border text-left transition-all',
                settings.aiProvider === opt.id
                  ? 'border-accent bg-accent/5 ring-1 ring-accent/20'
                  : 'border-gray-200 hover:border-gray-300'
              )}
            >
              <div className="text-sm font-medium">{opt.label}</div>
              <div className="text-xs text-gray-500">{opt.desc}</div>
            </button>
          ))}
        </div>

        {/* OpenAI Settings */}
        {settings.aiProvider === 'openai' && (
          <div className="space-y-3 pt-2 border-t border-gray-100">
            {/* Env key status */}
            <div className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm',
              settings.envKeyDetected ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'
            )}>
              {settings.envKeyDetected ? <Wifi size={14} /> : <WifiOff size={14} />}
              {settings.envKeyDetected
                ? 'OPENAI_API_KEY detected from environment'
                : 'OPENAI_API_KEY not found in environment'}
            </div>

            <div>
              <label className="text-xs text-gray-500">
                API Key {settings.envKeyDetected ? '(override environment key)' : '(required)'}
              </label>
              <div className="relative">
                <input
                  className="input-field pr-10 font-mono text-xs"
                  type={showKey ? 'text' : 'password'}
                  value={settings.openaiApiKey}
                  onChange={e => handleSave({ openaiApiKey: e.target.value })}
                  placeholder={settings.envKeyDetected ? 'Using environment key' : 'sk-...'}
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                {settings.envKeyDetected
                  ? 'Environment key will be used unless overridden here. Manual entry takes priority.'
                  : 'Enter your OpenAI API key. It will be stored locally.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500">Base URL</label>
                <input
                  className="input-field text-xs"
                  value={settings.openaiBaseUrl}
                  onChange={e => handleSave({ openaiBaseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Model</label>
                <input
                  className="input-field text-xs"
                  value={settings.openaiModel}
                  onChange={e => handleSave({ openaiModel: e.target.value })}
                  placeholder="gpt-4o-mini"
                />
              </div>
            </div>
          </div>
        )}

        {/* Ollama Settings */}
        {settings.aiProvider === 'ollama' && (
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500">Endpoint</label>
                <input
                  className="input-field text-xs"
                  value={settings.ollamaEndpoint}
                  onChange={e => handleSave({ ollamaEndpoint: e.target.value })}
                  placeholder="http://localhost:11434"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500">Model</label>
                <input
                  className="input-field text-xs"
                  value={settings.ollamaModel}
                  onChange={e => handleSave({ ollamaModel: e.target.value })}
                  placeholder="llama3.2"
                />
              </div>
            </div>
          </div>
        )}

        {/* Test Connection */}
        {settings.aiProvider !== 'none' && (
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleTestConnection}
              disabled={testing}
              className="btn-secondary flex items-center gap-1.5"
            >
              {testing ? <Loader2 size={14} className="animate-spin" /> : <Wifi size={14} />}
              Test Connection
            </button>
            {testResult && (
              <span className={cn('text-sm flex items-center gap-1', testResult.ok ? 'text-green-600' : 'text-danger')}>
                {testResult.ok ? <Check size={14} /> : <AlertCircle size={14} />}
                {testResult.message}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Work Capacity */}
      <section className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Work Capacity</h2>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-gray-500">Daily Total (minutes)</label>
            <input
              className="input-field"
              type="number"
              value={settings.dailyCapacityMinutes}
              onChange={e => handleSave({ dailyCapacityMinutes: parseInt(e.target.value) || 360 })}
            />
            <p className="text-xs text-gray-400 mt-0.5">{minutesToHuman(settings.dailyCapacityMinutes)}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">Deep Work (minutes)</label>
            <input
              className="input-field"
              type="number"
              value={settings.deepWorkMinutes}
              onChange={e => handleSave({ deepWorkMinutes: parseInt(e.target.value) || 240 })}
            />
            <p className="text-xs text-gray-400 mt-0.5">{minutesToHuman(settings.deepWorkMinutes)}</p>
          </div>
          <div>
            <label className="text-xs text-gray-500">Shallow Work (minutes)</label>
            <input
              className="input-field"
              type="number"
              value={settings.shallowWorkMinutes}
              onChange={e => handleSave({ shallowWorkMinutes: parseInt(e.target.value) || 120 })}
            />
            <p className="text-xs text-gray-400 mt-0.5">{minutesToHuman(settings.shallowWorkMinutes)}</p>
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-500 block mb-2">Work Days</label>
          <div className="flex gap-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
              <button
                key={i}
                onClick={() => {
                  const days = settings.workDays.includes(i)
                    ? settings.workDays.filter(d => d !== i)
                    : [...settings.workDays, i].sort();
                  handleSave({ workDays: days });
                }}
                className={cn(
                  'w-10 h-10 rounded-full text-xs font-medium transition-colors',
                  settings.workDays.includes(i)
                    ? 'bg-accent text-white'
                    : 'bg-surface-1 text-gray-500 hover:bg-surface-2'
                )}
              >
                {day}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Defaults */}
      <section className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-gray-700">Defaults</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Default Category</label>
            <select
              className="input-field"
              value={settings.defaultCategory}
              onChange={e => handleSave({ defaultCategory: e.target.value })}
            >
              {['research', 'writing', 'collaboration', 'meeting', 'admin', 'reading', 'coding', 'review', 'reporting', 'personal'].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500">Default Energy Type</label>
            <select
              className="input-field"
              value={settings.defaultEnergyType}
              onChange={e => handleSave({ defaultEnergyType: e.target.value as any })}
            >
              <option value="deep">Deep Work</option>
              <option value="shallow">Shallow Work</option>
            </select>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="card p-5 space-y-2">
        <h2 className="text-sm font-medium text-gray-700">About</h2>
        <p className="text-xs text-gray-500">
          Work Planner v1.0.0 — Local-first desktop productivity tool.
        </p>
        <p className="text-xs text-gray-400">
          Data is stored locally on your machine. AI features require configuration above.
        </p>
      </section>
    </div>
  );
}
