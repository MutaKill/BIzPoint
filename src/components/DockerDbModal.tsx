import React, { useState } from 'react';
import {
  X,
  Database,
  Terminal,
  Copy,
  Check,
  Server,
  Layers,
  FileCode,
  ShieldCheck,
} from 'lucide-react';

interface DockerDbModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DockerDbModal: React.FC<DockerDbModalProps> = ({ isOpen, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'quick' | 'schema' | 'compose'>('quick');

  if (!isOpen) return null;

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const dockerComposeCmd = 'docker compose up --build -d';
  const psqlConnStr = 'postgresql://bizpoint_user:bizpoint_secret_password_2026@localhost:5432/bizpoint_db';
  const psqlCliCmd = 'docker exec -it bizpoint-postgres psql -U bizpoint_user -d bizpoint_db';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Integrasi Docker & PostgreSQL BizPoint
              </h2>
              <p className="text-xs text-slate-300">
                Aplikasi siap jalan langsung di container Docker & PostgreSQL 15
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 p-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('quick')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'quick'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Perintah Jalankan</span>
          </button>
          <button
            onClick={() => setActiveTab('compose')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'compose'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>docker-compose.yml</span>
          </button>
          <button
            onClick={() => setActiveTab('schema')}
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'schema'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Skema SQL (init.sql)</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          
          {activeTab === 'quick' && (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-900 leading-relaxed">
                  Semua file konfigurasi (<code>Dockerfile</code>, <code>docker-compose.yml</code>, dan <code>db/init.sql</code>) sudah terpasang lengkap di root proyek aplikasi Anda.
                </div>
              </div>

              {/* Step 1: Run Command */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  1. Perintah Menjalankan Aplikasi & Database PostgreSQL:
                </label>
                <div className="flex items-center justify-between p-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl shadow-inner">
                  <span>{dockerComposeCmd}</span>
                  <button
                    onClick={() => copyToClipboard(dockerComposeCmd, 'cmd')}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
                    title="Salin Perintah"
                  >
                    {copiedKey === 'cmd' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Step 2: Connection String */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  2. PostgreSQL Connection URI (Port 5432):
                </label>
                <div className="flex items-center justify-between p-3 bg-slate-900 text-blue-300 font-mono text-xs rounded-xl shadow-inner">
                  <span className="truncate pr-2">{psqlConnStr}</span>
                  <button
                    onClick={() => copyToClipboard(psqlConnStr, 'uri')}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
                    title="Salin URI"
                  >
                    {copiedKey === 'uri' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Step 3: PSQL Terminal */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  3. Buka Terminal PostgreSQL (psql):
                </label>
                <div className="flex items-center justify-between p-3 bg-slate-900 text-amber-300 font-mono text-xs rounded-xl shadow-inner">
                  <span className="truncate pr-2">{psqlCliCmd}</span>
                  <button
                    onClick={() => copyToClipboard(psqlCliCmd, 'psql')}
                    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors"
                    title="Salin Perintah"
                  >
                    {copiedKey === 'psql' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Info Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
                <div className="bg-slate-100 p-2 font-bold text-slate-800 border-b border-slate-200">
                  Parameter Konfigurasi Default:
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="p-2 flex justify-between">
                    <span className="text-slate-500">Database Name:</span>
                    <span className="font-mono font-semibold">bizpoint_db</span>
                  </div>
                  <div className="p-2 flex justify-between">
                    <span className="text-slate-500">Username:</span>
                    <span className="font-mono font-semibold">bizpoint_user</span>
                  </div>
                  <div className="p-2 flex justify-between">
                    <span className="text-slate-500">Web App Port:</span>
                    <span className="font-mono font-semibold">3000 (http://localhost:3000)</span>
                  </div>
                  <div className="p-2 flex justify-between">
                    <span className="text-slate-500">Database Engine:</span>
                    <span className="font-semibold text-blue-700">PostgreSQL 15 Alpine</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'compose' && (
            <div className="space-y-2">
              <span className="text-xs text-slate-500 block">
                File <code>docker-compose.yml</code> mendefinisikan 2 container: service PostgreSQL (dengan persistent volume) dan service aplikasi BizPoint.
              </span>
              <pre className="p-3 bg-slate-900 text-slate-100 text-xs font-mono rounded-2xl overflow-x-auto max-h-72">
{`version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: bizpoint-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: bizpoint_db
      POSTGRES_USER: bizpoint_user
      POSTGRES_PASSWORD: bizpoint_secret_password_2026
    ports:
      - "5432:5432"
    volumes:
      - bizpoint_pgdata:/var/lib/postgresql/data
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro

  app:
    build: .
    container_name: bizpoint-web
    ports:
      - "3000:3000"
    depends_on:
      - postgres`}
              </pre>
            </div>
          )}

          {activeTab === 'schema' && (
            <div className="space-y-2">
              <span className="text-xs text-slate-500 block">
                File <code>db/init.sql</code> memuat relasi tabel <code>students</code>, <code>products</code>, <code>orders</code>, <code>order_items</code>, dan <code>stock_logs</code> beserta data awal lengkap.
              </span>
              <pre className="p-3 bg-slate-900 text-emerald-400 text-xs font-mono rounded-2xl overflow-x-auto max-h-72">
{`-- Tabel Data Siswa
CREATE TABLE students (
    id VARCHAR(50) PRIMARY KEY,
    nis VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    balance NUMERIC(12, 2) DEFAULT 0.00,
    phone VARCHAR(30)
);

-- Tabel Inventaris & Stok Barang
CREATE TABLE products (
    id VARCHAR(50) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    category_id VARCHAR(50),
    cost_price NUMERIC(12, 2) NOT NULL,
    selling_price NUMERIC(12, 2) NOT NULL,
    stock INT NOT NULL,
    min_stock INT NOT NULL,
    unit VARCHAR(30)
);

-- Tabel Transaksi Real-time
CREATE TABLE orders (
    id VARCHAR(50) PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    total_profit NUMERIC(12, 2) NOT NULL,
    fulfillment_type VARCHAR(20) NOT NULL, -- ambil / antar
    payment_method VARCHAR(30) NOT NULL,   -- cash / qris
    payment_status VARCHAR(30) NOT NULL    -- belum_bayar / lunas
);`}
              </pre>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="py-2 px-5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
