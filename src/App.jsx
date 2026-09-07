import React, { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './lib/api';
import TokenInput from './components/TokenInput';
import GlobalConfig from './components/GlobalConfig';
import BulkForm from './components/BulkForm';
import BulkDownload from './components/BulkDownload';
import { Layers, Send, AlertCircle, UploadCloud, Trash2, Download } from 'lucide-react';

const GlobalLampiranDropzone = ({ lampirans, onLampiransChange, disabled }) => {
  const [isDragActive, setIsDragActive] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (disabled) return;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const newFiles = Array.from(e.dataTransfer.files);
      onLampiransChange([...(lampirans || []), ...newFiles]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      onLampiransChange([...(lampirans || []), ...newFiles]);
    }
    e.target.value = null;
  };

  const removeFile = (e, index) => {
    e.stopPropagation();
    const newLampirans = [...(lampirans || [])];
    newLampirans.splice(index, 1);
    onLampiransChange(newLampirans);
  };

  return (
    <div 
      className={`drop-zone ${isDragActive ? 'drop-zone-active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => !disabled && fileInputRef.current.click()}
      style={{ opacity: disabled ? 0.6 : 1, cursor: disabled ? 'not-allowed' : 'pointer', padding: '1rem', marginTop: '0.5rem' }}
    >
      <input 
        type="file" 
        multiple
        style={{ display: 'none' }}
        ref={fileInputRef}
        onChange={handleChange}
        disabled={disabled}
      />
      {lampirans && lampirans.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', width: '100%' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textAlign: 'left', marginBottom: '0.25rem' }}>
            {lampirans.length} File Terpilih:
          </div>
          {lampirans.map((f, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-color)', padding: '0.5rem', borderRadius: '6px', fontSize: '0.85rem', border: '1px solid var(--surface-border)' }}>
              <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '85%' }}>{f.name}</span>
              <button 
                type="button"
                onClick={(e) => removeFile(e, i)}
                style={{ background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '0.2rem' }}
                title="Hapus Lampiran"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <div style={{ fontSize: '0.85rem', color: 'var(--primary-color)', marginTop: '0.5rem', fontWeight: 500 }}>
            + Tambah file lain
          </div>
        </div>
      ) : (
        <>
          <UploadCloud size={32} color="var(--text-secondary)" style={{ marginBottom: '0.5rem' }} />
          <span className="drop-zone-text" style={{ fontSize: '0.9rem' }}>Klik atau Drag & Drop File Lampiran (Opsional)</span>
        </>
      )}
    </div>
  );
};

function App() {
  const [token, setToken] = useState(localStorage.getItem('srikandi_token') || '');
  const [decodedToken, setDecodedToken] = useState(null);
  const [activeTab, setActiveTab] = useState('sender');
  
  const [globalConfig, setGlobalConfig] = useState({
    unitKerja: null,
    jenisNaskah: null,
    sifatNaskah: null,
    klasifikasi: null,
    tujuan: null,
    verifikator: null,
    penandatangan: null,
    organisasi_created_nama: '',
    public_created_nama: '',
    jabatan_created_nama: ''
  });

  const [bulkData, setBulkData] = useState([
    { id: Date.now(), hal: '', ringkasan: '', file: null, lampirans: [], status: 'idle', log: '' }
  ]);

  const [globalLampirans, setGlobalLampirans] = useState([]);
  const [lampiranMode, setLampiranMode] = useState('tanpa'); // 'tanpa' | 'kolektif' | 'per-surat'

  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setDecodedToken(decoded);
        localStorage.setItem('srikandi_token', token);
      } catch (err) {
        console.error('Invalid token', err);
        setDecodedToken(null);
      }
    } else {
      setDecodedToken(null);
      localStorage.removeItem('srikandi_token');
    }
  }, [token]);

  const processBulk = async () => {
    setIsProcessing(true);
    
    // Process sequentially
    for (let i = 0; i < bulkData.length; i++) {
      const item = bulkData[i];
      if (item.status === 'success') continue;
      
      updateItemStatus(item.id, 'loading', 'Mengirim data...');
      
      try {
        updateItemStatus(item.id, 'loading', 'Mengambil nomor naskah...');
        const url = `/master/api/tatanaskah/penomoran-otomatis/get-nomor?singkatan_org=Kk.13.29.01&jenis_naskah_id=${globalConfig.jenisNaskah.id}&sifat_naskah_id=${globalConfig.sifatNaskah.id}&klasifikasi_id=${globalConfig.klasifikasi.id}&tipe_nomor=SURAT KELUAR&organisasi_id=${globalConfig.unitKerja.id}`;
        const resNomor = await api.get(url);
        const nomorNaskah = resNomor.data?.result || resNomor.data?.nomor || '';

        if (!nomorNaskah) {
          throw new Error("Gagal mengambil nomor naskah");
        }

        updateItemStatus(item.id, 'loading', `Mengirim dengan nomor ${nomorNaskah}...`);
        
        const formData = new FormData();
        formData.append('nomor', nomorNaskah);
        formData.append('hal', item.hal);
        formData.append('ringkasan', item.ringkasan);
        formData.append('jenis_naskah_id', globalConfig.jenisNaskah.id);
        formData.append('jenis_naskah_nama', globalConfig.jenisNaskah.text);
        formData.append('sifat_naskah_id', globalConfig.sifatNaskah.id);
        formData.append('sifat_naskah_nama', globalConfig.sifatNaskah.text);
        formData.append('urgensi_naskah_id', '0');
        formData.append('klasifikasi_id', globalConfig.klasifikasi.id);
        formData.append('klasifikasi_nama', globalConfig.klasifikasi.text);
        formData.append('sender_user_id', globalConfig.unitKerja.id);
        formData.append('sender_user_nama', globalConfig.unitKerja.text);
        
        formData.append('status', 'TRANSAKSI');
        formData.append('jenis_perkembangan', 'ASLI');
        formData.append('ttd', 'TTE');
        formData.append('tipe_tte', 'VISIBLE');
        formData.append('ukuran_qr', '3X3');
        formData.append('naskah_masuk_id', '0');
        formData.append('document_mode', 'NASKAH KELUAR');
        formData.append('is_naskah_final', '0');
        
        formData.append('organisasi_created_nama', globalConfig.organisasi_created_nama);
        formData.append('public_created_nama', globalConfig.public_created_nama);
        formData.append('jabatan_created_nama', globalConfig.jabatan_created_nama);
        
        if (item.file) {
          formData.append('file', item.file);
        }
        
        // Lampiran sesuai mode aktif
        const activeLampirans = lampiranMode === 'kolektif' 
          ? globalLampirans 
          : lampiranMode === 'per-surat' 
            ? (item.lampirans || []) 
            : [];
        activeLampirans.forEach((lampiran, idx) => {
          formData.append(`lampirans[${idx}][file]`, lampiran);
          formData.append(`lampirans[${idx}][naskah]`, 'KELUAR');
        });
        
        // Tujuan
        const tj = globalConfig.tujuan.original || {};
        formData.append('tujuans[0][to_user_id]', tj.user_id || tj.pengguna_id || tj.id || globalConfig.tujuan.id);
        formData.append('tujuans[0][organisasi_id]', tj.organisasi_id || '');
        formData.append('tujuans[0][nama]', tj.nama || '');
        formData.append('tujuans[0][jabatan]', tj.jabatan || '');
        formData.append('tujuans[0][instansi]', tj.instansi || '');
        formData.append('tujuans[0][nama_pengguna]', tj.nama || '');
        formData.append('tujuans[0][to_jabatan_id]', tj.jabatan_id || '');
        formData.append('tujuans[0][to_organisasi_id]', tj.organisasi_id || '');
        formData.append('tujuans[0][to_public_organisasi_id]', tj.public_organisasi_id || '');
        formData.append('tujuans[0][jenis]', 'UTAMA');
        formData.append('tujuans[0][naskah]', '');
        formData.append('tujuans[0][nama_organisasi]', tj.unit_kerja || '');
        
        // Verifikator
        if (Array.isArray(globalConfig.verifikator)) {
          globalConfig.verifikator.forEach((v, idx) => {
            formData.append(`verifikators[${idx}][user_id]`, v.original?.user_id || v.original?.pengguna_id || v.id);
          });
        } else if (globalConfig.verifikator) {
          const v = globalConfig.verifikator;
          formData.append('verifikators[0][user_id]', v.original?.user_id || v.original?.pengguna_id || v.id);
        }
        
        // Penandatangan
        if (Array.isArray(globalConfig.penandatangan)) {
          globalConfig.penandatangan.forEach((p, idx) => {
            const po = p.original || {};
            formData.append(`penandatanganans[${idx}][user_id]`, po.pengguna_id || po.user_id || p.id);
            formData.append(`penandatanganans[${idx}][filename]`, '');
          });
        } else if (globalConfig.penandatangan) {
          const p = globalConfig.penandatangan;
          const po = p.original || {};
          formData.append('penandatanganans[0][user_id]', po.pengguna_id || po.user_id || p.id);
          formData.append('penandatanganans[0][filename]', '');
        }

        const response = await api.post('/naskah-keluar/api/naskah-dinas/registrasi-naskah-dinas-keluar', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        
        updateItemStatus(item.id, 'success', 'Berhasil dikirim!');
      } catch (err) {
        console.error('Error submitting item:', err);
        updateItemStatus(item.id, 'error', `Gagal: ${err.message}`);
        // Optionally break on first error
        // setIsProcessing(false);
        // return;
      }
    }
    
    setIsProcessing(false);
  };

  const updateItemStatus = (id, status, log) => {
    setBulkData(prev => prev.map(item => 
      item.id === id ? { ...item, status, log } : item
    ));
  };

  const isConfigValid = () => {
    return (
      globalConfig.unitKerja &&
      globalConfig.jenisNaskah &&
      globalConfig.sifatNaskah &&
      globalConfig.klasifikasi &&
      globalConfig.tujuan &&
      (Array.isArray(globalConfig.verifikator) ? globalConfig.verifikator.length > 0 : globalConfig.verifikator) &&
      (Array.isArray(globalConfig.penandatangan) ? globalConfig.penandatangan.length > 0 : globalConfig.penandatangan)
    );
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Srikandi Bulk Sender</h1>
        <p>Aplikasi untuk mengirim surat massal ke Srikandi secara otomatis</p>
      </header>

      <TokenInput token={token} setToken={setToken} decodedToken={decodedToken} />

      {decodedToken && (
        <>
          {/* TAB NAVIGATION */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: 'var(--surface-color)', padding: '0.5rem', borderRadius: '12px', border: '1px solid var(--surface-border)' }}>
            <button
              onClick={() => setActiveTab('sender')}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', fontWeight: 600, fontSize: '1rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                background: activeTab === 'sender' ? 'var(--primary-color)' : 'transparent',
                color: activeTab === 'sender' ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.2s ease'
              }}
            >
              <Send size={18} /> Bulk Sender
            </button>
            <button
              onClick={() => setActiveTab('download')}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '8px', border: 'none', fontWeight: 600, fontSize: '1rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                background: activeTab === 'download' ? 'var(--primary-color)' : 'transparent',
                color: activeTab === 'download' ? '#fff' : 'var(--text-secondary)',
                transition: 'all 0.2s ease'
              }}
            >
              <Download size={18} /> Bulk Download
            </button>
          </div>

          {activeTab === 'sender' && (
            <>
              <GlobalConfig 
                token={token} 
                decodedToken={decodedToken}
            config={globalConfig}
            setConfig={setGlobalConfig}
          />

          {isConfigValid() ? (
            <>
              {/* LAMPIRAN MODE TOGGLE */}
              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Layers size={20} />
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Mode Lampiran</h3>
                </div>

                {/* Toggle Switch */}
                <div style={{ display: 'flex', gap: '0', marginBottom: '1rem', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--surface-border)', width: 'fit-content' }}>
                  <button
                    onClick={() => { setLampiranMode('tanpa'); }}
                    disabled={isProcessing}
                    style={{
                      padding: '0.6rem 1.2rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      background: lampiranMode === 'tanpa' ? 'var(--accent-color)' : 'var(--surface-color)',
                      color: lampiranMode === 'tanpa' ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    🚫 Tanpa Lampiran
                  </button>
                  <button
                    onClick={() => { setLampiranMode('kolektif'); }}
                    disabled={isProcessing}
                    style={{
                      padding: '0.6rem 1.2rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      background: lampiranMode === 'kolektif' ? 'var(--accent-color)' : 'var(--surface-color)',
                      color: lampiranMode === 'kolektif' ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    📎 Kolektif (Semua Surat)
                  </button>
                  <button
                    onClick={() => { setLampiranMode('per-surat'); }}
                    disabled={isProcessing}
                    style={{
                      padding: '0.6rem 1.2rem',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      border: 'none',
                      cursor: isProcessing ? 'not-allowed' : 'pointer',
                      background: lampiranMode === 'per-surat' ? 'var(--accent-color)' : 'var(--surface-color)',
                      color: lampiranMode === 'per-surat' ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    📄 Per Surat (Berbeda Tiap Surat)
                  </button>
                </div>

                {lampiranMode === 'kolektif' ? (
                  <>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      File yang diupload di sini akan dilampirkan ke <strong>semua</strong> surat yang akan dikirim.
                    </p>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <GlobalLampiranDropzone 
                        lampirans={globalLampirans}
                        onLampiransChange={setGlobalLampirans}
                        disabled={isProcessing}
                      />
                    </div>
                  </>
                ) : lampiranMode === 'per-surat' ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Upload lampiran yang berbeda di setiap baris surat pada tabel di bawah.
                  </p>
                ) : (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Surat akan dikirim tanpa file lampiran.
                  </p>
                )}
              </div>

              <BulkForm 
                data={bulkData}
                setData={setBulkData}
                onProcess={processBulk}
                isProcessing={isProcessing}
                lampiranMode={lampiranMode}
              />
            </>
          ) : (
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <AlertCircle size={20} />
              <p>Mohon lengkapi konfigurasi Master Data di atas sebelum mengisi data surat.</p>
            </div>
          )}
          </>
          )}

          {activeTab === 'download' && (
            <BulkDownload token={token} decodedToken={decodedToken} />
          )}
        </>
      )}
    </div>
  );
}

export default App;
