import React, { useState } from 'react';
import api from '../lib/api';
import { Download, RefreshCw, CheckSquare, Square, FileText } from 'lucide-react';
import Swal from 'sweetalert2';

const BulkDownload = ({ token, decodedToken }) => {
  const [documents, setDocuments] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(null);

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const filterParams = [
        'filters%5Btanggal%5D%5Bvalue%5D=',
        'filters%5Bnomor%5D%5Bvalue%5D=',
        'filters%5Bhal%5D%5Bvalue%5D=',
        'filters%5Borganisasi_created_nama%5D%5Bvalue%5D=',
        'filters%5Bstatus_verifikator%5D%5Bvalue%5D=',
        'filters%5Bstatus_penandatangan%5D%5Bvalue%5D=',
        'filters%5Bstatus_send%5D%5Bvalue%5D=',
        'filters%5Bstatus_berkas%5D%5Bvalue%5D='
      ].join('&');
      const url = `/naskah-keluar/api/log-naskah/log-naskah-keluar?cursor=null&rows=50&user_id=${decodedToken.id}&sortField=&sortOrder=null&${filterParams}`;
      const res = await api.get(url);
      if (res.data && res.data.success) {
        setDocuments(res.data.result.data || []);
        setSelectedIds([]); // reset selection
      } else {
        Swal.fire('Gagal', 'Gagal mengambil data log naskah', 'error');
      }
    } catch (error) {
      console.error(error);
      Swal.fire('Error', error.message || 'Terjadi kesalahan saat mengambil data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (documents.length === 0) return;
    if (selectedIds.length === documents.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(documents.map(doc => doc.id));
    }
  };

  const handleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const downloadSelected = async () => {
    if (selectedIds.length === 0) return;
    
    setIsDownloading(true);
    const selectedDocs = documents.filter(doc => selectedIds.includes(doc.id));
    let successCount = 0;
    
    for (let i = 0; i < selectedDocs.length; i++) {
      const doc = selectedDocs[i];
      setDownloadProgress(`Mengunduh ${i + 1} dari ${selectedDocs.length}...`);
      
      try {
        const fileConvert = encodeURIComponent(doc.file_convert);
        const filePath = encodeURIComponent(doc.file_path);
        const url = `/storage/geturlpreview?filename=${fileConvert}&folder=${filePath}&bucket=srikandi-prod`;
        
        const res = await api.get(url);
        if (res.data && res.data.url) {
          // Buka presigned URL di tab baru
          const a = document.createElement('a');
          a.href = res.data.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          successCount++;
          
          // Beri jeda kecil agar browser tidak ngeblokir popup multiple tab
          await new Promise(r => setTimeout(r, 600));
        } else {
          console.error('Failed to get URL for', doc.id);
        }
      } catch (err) {
        console.error('Download error for', doc.id, err);
      }
    }
    
    setIsDownloading(false);
    setDownloadProgress(null);
    Swal.fire('Selesai', `Berhasil memproses ${successCount} dari ${selectedDocs.length} dokumen.`, 'success');
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={24} /> Log Naskah Keluar
        </h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn-secondary" 
            onClick={fetchDocuments} 
            disabled={isLoading || isDownloading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
            Ambil Data
          </button>
          <button 
            className="btn-primary" 
            onClick={downloadSelected} 
            disabled={selectedIds.length === 0 || isLoading || isDownloading}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Download size={18} />
            {isDownloading ? downloadProgress : `Download Terpilih (${selectedIds.length})`}
          </button>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ width: '40px', textAlign: 'center', padding: '1rem' }}>
                <div onClick={handleSelectAll} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'center' }}>
                  {documents.length > 0 && selectedIds.length === documents.length ? (
                    <CheckSquare size={20} color="var(--primary-color)" />
                  ) : (
                    <Square size={20} />
                  )}
                </div>
              </th>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Tanggal</th>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Nomor Naskah</th>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Hal / Ringkasan</th>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                  {isLoading ? 'Mengambil data...' : 'Tidak ada data. Silakan klik "Ambil Data" untuk memuat log naskah keluar.'}
                </td>
              </tr>
            ) : (
              documents.map(doc => (
                <tr key={doc.id} style={{ borderBottom: '1px solid var(--surface-border)', background: selectedIds.includes(doc.id) ? 'rgba(0, 102, 204, 0.05)' : 'transparent' }}>
                  <td style={{ textAlign: 'center', padding: '1rem' }}>
                    <div onClick={() => handleSelect(doc.id)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'center' }}>
                      {selectedIds.includes(doc.id) ? (
                        <CheckSquare size={20} color="var(--primary-color)" />
                      ) : (
                        <Square size={20} color="var(--border-color)" />
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '1rem' }}>{doc.tanggal}</td>
                  <td style={{ padding: '1rem' }}><strong>{doc.nomor || '-'}</strong></td>
                  <td style={{ padding: '1rem' }}>{doc.hal}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ 
                      padding: '4px 8px', 
                      borderRadius: '12px', 
                      fontSize: '0.8rem', 
                      fontWeight: 600,
                      background: doc.status === 'TRANSAKSI' ? 'var(--success-color)' : 'var(--border-color)',
                      color: doc.status === 'TRANSAKSI' ? '#fff' : 'var(--text-color)'
                    }}>
                      {doc.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BulkDownload;
