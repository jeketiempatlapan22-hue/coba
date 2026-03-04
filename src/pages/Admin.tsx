import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings, Save, Power, Eye, MessageSquare, Link, Type, AlignLeft, Key } from 'lucide-react';
import RamadanLayout from '../components/RamadanLayout';
import HlsPlayer from '../components/HlsPlayer';

export default function Admin() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<any>({
    is_live: false,
    title: '',
    description: '',
    m3u8_url: '',
    youtube_chat_url: '',
    user_password: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [previewUrl, setPreviewUrl] = useState('');
  const [previewChatUrl, setPreviewChatUrl] = useState('');

  useEffect(() => {
    const role = sessionStorage.getItem('stream_role');
    const password = sessionStorage.getItem('stream_password');

    if (role !== 'admin' || !password) {
      navigate('/');
      return;
    }

    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        setSettings(data);
        setPreviewUrl(data.m3u8_url);
        setPreviewChatUrl(data.youtube_chat_url);
        setLoading(false);
      })
      .catch(() => {
        setError('Gagal memuat pengaturan');
        setLoading(false);
      });
  }, [navigate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPreviewUrl(settings.m3u8_url);
      setPreviewChatUrl(settings.youtube_chat_url);
    }, 1000);
    return () => clearTimeout(timer);
  }, [settings.m3u8_url, settings.youtube_chat_url]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setSettings((prev: any) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleToggleLive = () => {
    setSettings((prev: any) => ({
      ...prev,
      is_live: !prev.is_live,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const password = sessionStorage.getItem('stream_password');
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...settings, password }),
      });

      if (res.ok) {
        setSuccess('Pengaturan berhasil disimpan');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        const data = await res.json();
        setError(data.error || 'Gagal menyimpan pengaturan');
      }
    } catch (err) {
      setError('Terjadi kesalahan koneksi');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <RamadanLayout>
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-400"></div>
        </div>
      </RamadanLayout>
    );
  }

  return (
    <RamadanLayout>
      <div className="max-w-7xl mx-auto w-full p-4 md:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Settings Panel */}
        <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-6 shadow-2xl">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800">
            <Settings className="h-6 w-6 text-amber-400" />
            <h1 className="text-2xl font-bold text-slate-100 font-serif">Admin Panel</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Live Toggle */}
            <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-xl border border-slate-700">
              <div>
                <h3 className="text-lg font-medium text-slate-200">Status Siaran</h3>
                <p className="text-sm text-slate-400">Nyalakan atau matikan siaran untuk penonton</p>
              </div>
              <button
                type="button"
                onClick={handleToggleLive}
                className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                  settings.is_live ? 'bg-amber-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                    settings.is_live ? 'translate-x-7' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Title & Description */}
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-1">
                  <Type className="h-4 w-4" /> Judul Siaran
                </label>
                <input
                  type="text"
                  name="title"
                  value={settings.title}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-1">
                  <AlignLeft className="h-4 w-4" /> Deskripsi
                </label>
                <textarea
                  name="description"
                  value={settings.description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* URLs */}
            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-1">
                  <Link className="h-4 w-4" /> Link m3u8 (Player)
                </label>
                <input
                  type="url"
                  name="m3u8_url"
                  value={settings.m3u8_url}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono text-sm"
                  required
                />
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-1">
                  <MessageSquare className="h-4 w-4" /> Link YouTube (Live Chat)
                </label>
                <input
                  type="url"
                  name="youtube_chat_url"
                  value={settings.youtube_chat_url}
                  onChange={handleChange}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono text-sm"
                  placeholder="https://www.youtube.com/live_chat?v=..."
                />
              </div>
            </div>

            {/* Access Password */}
            <div className="pt-4 border-t border-slate-800">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-1">
                <Key className="h-4 w-4" /> Sandi Akses Penonton
              </label>
              <input
                type="text"
                name="user_password"
                value={settings.user_password}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                required
              />
            </div>

            {/* Messages */}
            {error && <p className="text-red-400 text-sm">{error}</p>}
            {success && <p className="text-green-400 text-sm">{success}</p>}

            {/* Actions */}
            <div className="pt-6 flex gap-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                <Save className="h-5 w-5" />
                {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/stream')}
                className="flex items-center justify-center gap-2 py-3 px-6 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl transition-colors border border-slate-700"
              >
                <Eye className="h-5 w-5" />
                Lihat Stream
              </button>
            </div>
          </form>
        </div>

        {/* Preview Panel */}
        <div className="flex flex-col gap-6">
          <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-2xl">
            <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <Eye className="h-5 w-5 text-amber-400" /> Preview Player
            </h2>
            <div className="bg-black rounded-xl overflow-hidden aspect-video border border-slate-800">
              {previewUrl ? (
                <HlsPlayer
                  url={previewUrl}
                  autoplay={settings.is_live}
                  controls={true}
                  muted={true}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500">
                  URL m3u8 kosong
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-2xl flex-1 min-h-[400px] flex flex-col">
            <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-amber-400" /> Preview Chat
            </h2>
            <div className="flex-1 bg-white rounded-xl overflow-hidden border border-slate-800">
              {previewChatUrl ? (
                <iframe
                  src={`${previewChatUrl}${previewChatUrl.includes('?') ? '&' : '?'}embed_domain=${window.location.hostname}`}
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  title="Live Chat Preview"
                ></iframe>
              ) : (
                <div className="h-full flex items-center justify-center bg-slate-900 text-slate-500">
                  URL YouTube Chat kosong
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </RamadanLayout>
  );
}
