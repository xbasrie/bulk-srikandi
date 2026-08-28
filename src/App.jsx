import React, { useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from './lib/api';
import TokenInput from './components/TokenInput';
import GlobalConfig from './components/GlobalConfig';
import BulkForm from './components/BulkForm';
import { Layers, Send, AlertCircle } from 'lucide-react';

function App() {
  const [token, setToken] = useState(localStorage.getItem('srikandi_token') || '');
  const [decodedToken, setDecodedToken] = useState(null);
  
  const [globalConfig, setGlobalConfig] = useState({
    unitKerja: null,
    jenisNaskah: null,
    sifatNaskah: null,
    klasifikasi: null,
    tujuan: null,
    verifikator: null,
    penandatangan: null,
    organisasi_created_nama: 'Sub Bagian Tata Usaha Kementerian Agama Kota Surabaya Provinsi Jawa Timur',
    public_created_nama: 'Kementerian Agama',
    jabatan_created_nama: 'Pranata Komputer Kankemenag Kota Surabaya'
  });

  const [bulkData, setBulkData] = useState([
    { id: Date.now(), hal: '', ringkasan: '', file: null, status: 'idle', log: '' }
  ]);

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
            formData.append(`penandatanganans[${idx}][organisasi_id]`, po.organisasi_id || decodedToken.organisasi_id);
            formData.append(`penandatanganans[${idx}][public_organisasi_id]`, po.public_organisasi_id || decodedToken.public_organisasi_id);
          });
        } else if (globalConfig.penandatangan) {
          const p = globalConfig.penandatangan;
          const po = p.original || {};
          formData.append('penandatanganans[0][user_id]', po.pengguna_id || po.user_id || p.id);
          formData.append('penandatanganans[0][filename]', '');
          formData.append('penandatanganans[0][organisasi_id]', po.organisasi_id || decodedToken.organisasi_id);
          formData.append('penandatanganans[0][public_organisasi_id]', po.public_organisasi_id || decodedToken.public_organisasi_id);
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
          <GlobalConfig 
            token={token} 
            decodedToken={decodedToken}
            config={globalConfig}
            setConfig={setGlobalConfig}
          />

          {isConfigValid() ? (
            <BulkForm 
              data={bulkData}
              setData={setBulkData}
              onProcess={processBulk}
              isProcessing={isProcessing}
            />
          ) : (
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <AlertCircle size={20} />
              <p>Mohon lengkapi konfigurasi Master Data di atas sebelum mengisi data surat.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
