import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import HlsPlayer from '../components/HlsPlayer';
import { io } from 'socket.io-client';
import { Users, AlertCircle } from 'lucide-react';
import RamadanLayout from '../components/RamadanLayout';

export default function Stream() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<any>(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null);

  useEffect(() => {
    const password = sessionStorage.getItem('stream_password');
    if (!password) {
      navigate('/');
      return;
    }

    // Verify password again
    fetch('/api/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
      .then((res) => {
        if (!res.ok) {
          sessionStorage.removeItem('stream_password');
          sessionStorage.removeItem('stream_role');
          navigate('/');
        }
      })
      .catch(() => {
        navigate('/');
      });

    // Fetch initial settings
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        setSettings(data);
        setLoading(false);
      });

    // Connect socket
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('viewer_count', (count: number) => {
      setViewerCount(count);
    });

    newSocket.on('settings_update', (newSettings: any) => {
      setSettings(newSettings);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [navigate]);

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
      <div className="max-w-7xl mx-auto w-full p-4 md:p-6 flex flex-col lg:flex-row gap-6">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Header */}
          <div className="flex items-center justify-between bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-800">
            <div>
              <h1 className="text-2xl font-bold text-amber-400 font-serif">{settings?.title || 'RealTimeStream'}</h1>
              <p className="text-slate-400 text-sm mt-1">{settings?.description || 'Menunggu siaran dimulai...'}</p>
            </div>
            <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
              <Users className="h-5 w-5 text-amber-400" />
              <span className="font-mono text-lg font-medium">{viewerCount}</span>
            </div>
          </div>

          {/* Video Player */}
          <div className="bg-black rounded-2xl overflow-hidden aspect-video relative border border-slate-800 shadow-2xl">
            {settings?.is_live ? (
              <HlsPlayer
                url={settings?.m3u8_url}
                autoplay={true}
                controls={true}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 text-slate-400">
                <AlertCircle className="h-16 w-16 mb-4 opacity-50" />
                <p className="text-xl font-medium">Siaran sedang offline</p>
                <p className="text-sm mt-2 opacity-75">Silakan tunggu admin memulai siaran.</p>
              </div>
            )}
          </div>
        </div>

        {/* Live Chat Area */}
        <div className="w-full lg:w-[400px] flex flex-col bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 overflow-hidden h-[600px] lg:h-auto">
          <div className="p-4 border-b border-slate-800 bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-200">Live Chat</h2>
          </div>
          <div className="flex-1 bg-white">
            {settings?.youtube_chat_url ? (
              <iframe
                src={`${settings.youtube_chat_url}${settings.youtube_chat_url.includes('?') ? '&' : '?'}embed_domain=${window.location.hostname}`}
                width="100%"
                height="100%"
                frameBorder="0"
                title="Live Chat"
              ></iframe>
            ) : (
              <div className="h-full flex items-center justify-center bg-slate-900 text-slate-500">
                Chat tidak tersedia
              </div>
            )}
          </div>
        </div>
      </div>
    </RamadanLayout>
  );
}
